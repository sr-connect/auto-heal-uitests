const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');
const OllamaClient = require('./ollama-client');
const UIAnalyzer = require('./ui-analyzer');

class TestHealer {
  constructor() {
    this.ollama = new OllamaClient();
    this.uiAnalyzer = new UIAnalyzer();
    this.testDir = path.join(__dirname, '..', 'tests');
    this.backupDir = path.join(__dirname, '..', 'test-backups');
    this.healingLog = [];
  }

  async initialize() {
    // Check Ollama connection
    const connected = await this.ollama.checkConnection();
    if (!connected) {
      throw new Error('Cannot connect to Ollama. Please ensure Ollama is running.');
    }

    // Ensure directories exist
    await fs.mkdir(this.backupDir, { recursive: true });
    
    console.log('Test Healer initialized successfully');
    return true;
  }

  async runTests() {
    try {
      console.log('Running Playwright tests...');
      execSync('npx playwright test --reporter=json --output-dir=test-results', {
        stdio: 'pipe',
        cwd: path.join(__dirname, '..')
      });
      console.log('All tests passed!');
      return { success: true, failures: [] };
    } catch (error) {
      console.log('Some tests failed, analyzing results...');
      return await this.parseTestResults();
    }
  }

  async parseTestResults() {
    try {
      const resultsPath = path.join(__dirname, '..', 'test-results', 'results.json');
      const results = JSON.parse(await fs.readFile(resultsPath, 'utf8'));
      
      const failures = [];
      
      const processSpecs = (specs, suiteFile) => {
        specs.forEach(spec => {
          spec.tests?.forEach(test => {
            const status = test.results?.[0]?.status;
            if (status === 'failed' || status === 'timedOut') {
              failures.push({
                title: spec.title,
                file: path.join(this.testDir, suiteFile),
                error: test.results[0].error?.message || 'Unknown error',
                line: this.extractLineNumber(test.results[0].error?.message),
                fullError: test.results[0].error
              });
            }
          });
        });
      };

      const processSuite = (suite) => {
        // Process specs at this level
        if (suite.specs && suite.specs.length > 0) {
          processSpecs(suite.specs, suite.file);
        }
        
        // Process nested suites
        if (suite.suites && suite.suites.length > 0) {
          suite.suites.forEach(processSuite);
        }
      };

      results.suites?.forEach(processSuite);
      return { success: failures.length === 0, failures };
    } catch (error) {
      console.error('Failed to parse test results:', error);
      return { success: false, failures: [] };
    }
  }

  extractLineNumber(errorMessage) {
    if (!errorMessage) return null;
    const match = errorMessage.match(/\.spec\.js:(\d+):/);
    return match ? parseInt(match[1]) : null;
  }

  async healFailingTests(failures) {
    const healingResults = [];
    
    for (const failure of failures) {
      console.log(`\nHealing test: ${failure.title}`);
      try {
        const result = await this.healSingleTest(failure);
        healingResults.push(result);
      } catch (error) {
        console.error(`Failed to heal test ${failure.title}:`, error);
        healingResults.push({
          testTitle: failure.title,
          success: false,
          error: error.message
        });
      }
    }
    
    return healingResults;
  }

  async healSingleTest(failure) {
    console.log(`🔍 Analyzing test: ${failure.title}`);
    
    // 1. Backup original test
    console.log('📂 Creating backup...');
    await this.backupTest(failure.file);
    
    // 2. Read test file
    console.log('📖 Reading test file...');
    const testContent = await fs.readFile(failure.file, 'utf8');
    
    // 3. Extract failing test function
    console.log('✂️  Extracting failing test code...');
    const failingTestCode = this.extractTestFunction(testContent, failure.title);
    
    // 4. REAL UI INSPECTION - Capture current website state
    console.log('🌐 Capturing current website UI state...');
    const currentUISnapshot = await this.captureCurrentUIState();
    
    // 5. Analyze selector mismatches
    console.log('🔍 Analyzing selector mismatches...');
    const selectorMappings = this.analyzeSelectorMismatches(failure, failingTestCode, currentUISnapshot);
    
    // 6. Generate healing prompt with REAL UI data
    console.log('📝 Generating healing prompt with UI inspection data...');
    const healingPrompt = this.generateHealingPrompt(failure, failingTestCode, selectorMappings, currentUISnapshot);
    
    // 7. Get LLM suggestion
    console.log('🤖 Calling Ollama LLM for healing suggestion...');
    console.log('   (This may take 10-30 seconds depending on your hardware)');
    const healedCode = await this.ollama.generateTestCode(healingPrompt);
    console.log('✅ LLM generated healing code!');
    console.log('📝 Generated code preview:');
    console.log('─'.repeat(50));
    console.log(healedCode.slice(0, 300) + (healedCode.length > 300 ? '...' : ''));
    console.log('─'.repeat(50));
    
    // 8. Apply the fix
    console.log('🔧 Applying the fix to test file...');
    const updatedTestContent = this.replaceTestFunction(testContent, failure.title, healedCode);
    await fs.writeFile(failure.file, updatedTestContent);
    
    // 9. Verify the fix
    console.log('🧪 Verifying the fix works...');
    const verificationResult = await this.verifyFix(failure.file, failure.title);
    
    if (verificationResult.success) {
      console.log('✅ Fix verified - test now passes!');
    } else {
      console.log('❌ Fix verification failed:', verificationResult.error);
    }
    
    // 10. Log the healing process
    this.logHealing(failure, healedCode, verificationResult);
    
    return {
      testTitle: failure.title,
      success: verificationResult.success,
      originalError: failure.error,
      healedCode: healedCode,
      changes: selectorMappings?.mappings || null
    };
  }

  async captureCurrentUIState() {
    try {
      console.log('   🚀 Launching browser for UI inspection...');
      const { chromium } = require('playwright');
      const browser = await chromium.launch({ headless: true });
      const page = await browser.newPage();
      
      console.log('   📱 Navigating to website...');
      await page.goto('http://localhost:8080', { waitUntil: 'networkidle' });
      
      console.log('   🔍 Extracting all interactive elements...');
      const elements = await page.evaluate(() => {
        const interactive = [];
        
        // Get all elements with IDs, classes, or that are interactive
        const allElements = document.querySelectorAll('*');
        
        allElements.forEach(el => {
          if (el.id || el.className || 
              el.tagName.match(/^(BUTTON|INPUT|A|SELECT|TEXTAREA)$/)) {
            
            const rect = el.getBoundingClientRect();
            const isVisible = rect.width > 0 && rect.height > 0 && 
                            getComputedStyle(el).visibility !== 'hidden' &&
                            getComputedStyle(el).display !== 'none';
            
            interactive.push({
              tagName: el.tagName.toLowerCase(),
              id: el.id || null,
              className: el.className || null,
              text: el.textContent?.trim().slice(0, 50) || '',
              visible: isVisible,
              selector: el.id ? `#${el.id}` : 
                       el.className ? `.${el.className.split(' ')[0]}` : 
                       el.tagName.toLowerCase()
            });
          }
        });
        
        return interactive;
      });
      
      console.log(`   ✅ Found ${elements.length} interactive elements`);
      await browser.close();
      
      return { elements, timestamp: new Date().toISOString() };
    } catch (error) {
      console.warn(`   ⚠️  Could not capture UI state: ${error.message}`);
      return null;
    }
  }

  analyzeSelectorMismatches(failure, testCode, uiSnapshot) {
    if (!uiSnapshot) {
      console.log('   ⚠️  No UI snapshot available for analysis');
      return null;
    }

    console.log('   🔍 Analyzing selector mismatches...');
    
    // Extract selectors from test code and error message
    const testSelectors = this.extractSelectorsFromTest(testCode);
    const errorSelectors = this.extractSelectorsFromError(failure.error);
    const allTestSelectors = [...testSelectors, ...errorSelectors];
    
    console.log(`   📋 Found ${allTestSelectors.length} selectors in test: ${allTestSelectors.join(', ')}`);
    
    const mappings = [];
    const availableElements = uiSnapshot.elements.filter(el => el.visible);
    
    allTestSelectors.forEach(selector => {
      // Check if selector exists in current UI
      const exactMatch = availableElements.find(el => el.selector === selector);
      
      if (!exactMatch) {
        // Find closest match using fuzzy matching
        const closestMatch = this.findClosestSelector(selector, availableElements);
        if (closestMatch) {
          mappings.push({
            old: selector,
            new: closestMatch.selector,
            confidence: closestMatch.confidence,
            reason: closestMatch.reason
          });
          console.log(`   🔀 Mapping: ${selector} → ${closestMatch.selector} (${closestMatch.confidence}% confidence)`);
        } else {
          console.log(`   ❌ No match found for: ${selector}`);
        }
      } else {
        console.log(`   ✅ Selector exists: ${selector}`);
      }
    });
    
    return { mappings, totalSelectors: allTestSelectors.length };
  }

  extractSelectorsFromTest(testCode) {
    const selectors = [];
    
    // Match Playwright selector patterns
    const patterns = [
      /page\.locator\(['"`]([^'"`]+)['"`]\)/g,
      /page\.click\(['"`]([^'"`]+)['"`]\)/g,
      /page\.fill\(['"`]([^'"`]+)['"`]/g,
      /waitForSelector\(['"`]([^'"`]+)['"`]\)/g
    ];
    
    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(testCode)) !== null) {
        selectors.push(match[1]);
      }
    });
    
    return [...new Set(selectors)]; // Remove duplicates
  }

  extractSelectorsFromError(errorMessage) {
    const selectors = [];
    
    // Extract from Playwright error messages
    const patterns = [
      /waiting for locator\(['"`]([^'"`]+)['"`]\)/g,
      /locator\(['"`]([^'"`]+)['"`]\)/g
    ];
    
    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(errorMessage)) !== null) {
        selectors.push(match[1]);
      }
    });
    
    return [...new Set(selectors)];
  }

  findClosestSelector(targetSelector, availableElements) {
    let bestMatch = null;
    let bestScore = 0;
    
    availableElements.forEach(element => {
      const score = this.calculateSelectorSimilarity(targetSelector, element);
      if (score > bestScore && score > 0.5) { // Minimum 50% confidence
        bestMatch = {
          selector: element.selector,
          confidence: Math.round(score * 100),
          reason: this.getMatchReason(targetSelector, element),
          element: element
        };
        bestScore = score;
      }
    });
    
    return bestMatch;
  }

  calculateSelectorSimilarity(target, element) {
    let score = 0;
    
    // ID-based similarity (highest priority)
    if (target.startsWith('#') && element.id) {
      const targetId = target.slice(1);
      const elementId = element.id;
      
      // Exact match
      if (targetId === elementId) return 1.0;
      
      // Partial match (e.g., 'about-button' vs 'aboutme-button')
      if (targetId.includes(elementId) || elementId.includes(targetId)) {
        score += 0.8;
      } else {
        // Check for similar words
        const targetWords = targetId.split(/[-_]/);
        const elementWords = elementId.split(/[-_]/);
        const commonWords = targetWords.filter(w => elementWords.includes(w));
        score += (commonWords.length / Math.max(targetWords.length, elementWords.length)) * 0.7;
      }
    }
    
    // Tag name similarity
    if (target.includes(element.tagName)) {
      score += 0.2;
    }
    
    // Text content similarity
    if (element.text && target.includes(element.text.toLowerCase())) {
      score += 0.3;
    }
    
    return score;
  }

  getMatchReason(target, element) {
    if (target.startsWith('#') && element.id) {
      const targetId = target.slice(1);
      const elementId = element.id;
      
      if (targetId.includes(elementId) || elementId.includes(targetId)) {
        return `Similar ID: '${targetId}' → '${elementId}'`;
      }
    }
    
    return `Best available match`;
  }

  generateHealingPrompt(failure, testCode, selectorMappings, currentUISnapshot) {
    let prompt = `Fix this failing Playwright test using REAL UI inspection data from the current website.

FAILING TEST:
${testCode}

ERROR MESSAGE:
${failure.error}

REAL UI INSPECTION RESULTS:
`;

    // Add selector mappings from real UI analysis
    if (selectorMappings && selectorMappings.mappings.length > 0) {
      prompt += `
🔍 SELECTOR ANALYSIS - Missing selectors found and mapped:
`;
      selectorMappings.mappings.forEach(mapping => {
        prompt += `- ${mapping.old} → ${mapping.new} (${mapping.confidence}% confidence - ${mapping.reason})\n`;
      });
      
      prompt += `
🎯 SOLUTION: Replace the failing selectors with the mapped ones above.
`;
    }

    // Add current UI elements for context
    if (currentUISnapshot && currentUISnapshot.elements) {
      const visibleElements = currentUISnapshot.elements.filter(el => el.visible && el.id);
      prompt += `\nCURRENT WEBSITE ELEMENTS WITH IDs:
`;
      visibleElements.slice(0, 15).forEach(el => {
        prompt += `- ${el.selector} (${el.tagName}) "${el.text}"\n`;
      });
    }

    // Analyze common error patterns with UI context
    if (failure.error.includes('Expected string:') && failure.error.includes('Received string:')) {
      const expectedMatch = failure.error.match(/Expected string:\s*[^\n]*"([^"]+)"/);
      const receivedMatch = failure.error.match(/Received string:\s*[^\n]*"([^"]+)"/);
      
      if (expectedMatch && receivedMatch) {
        const expected = expectedMatch[1];
        const received = receivedMatch[1];
        prompt += `
TEXT MISMATCH DETECTED:
- Test expects: "${expected}"
- Website shows: "${received}"
- SOLUTION: Update the expected text to "${received}"
`;
      }
    }

    if (failure.error.includes('waiting for locator')) {
      const selectorMatch = failure.error.match(/waiting for locator\(['"`]([^'"`]+)['"`]\)/);
      if (selectorMatch) {
        const failingSelector = selectorMatch[1];
        prompt += `
SELECTOR NOT FOUND: ${failingSelector}
- This selector does not exist in the current UI
- Check the SELECTOR ANALYSIS above for the correct replacement
`;
      }
    }

    prompt += `\nFIXING INSTRUCTIONS:
1. Use the SELECTOR MAPPINGS above to replace failing selectors
2. Update any text expectations to match current website content
3. Keep the same test structure and name
4. Use the same Playwright patterns (page.goto, page.locator, expect)

CRITICAL: Return ONLY the JavaScript test function code without any markdown formatting or explanations. 
The response should start with 'test(' and end with '});' and be valid JavaScript.

Always include the test name in quotes as the first parameter: test('test name goes here', async ({ page }) => { ... });`;

    return prompt;
  }

  extractTestFunction(testContent, testTitle) {
    const lines = testContent.split('\n');
    const testStart = lines.findIndex(line => 
      line.includes('test(') && line.includes(testTitle)
    );
    
    if (testStart === -1) return testContent;
    
    let braceCount = 0;
    let inTest = false;
    const testLines = [];
    
    for (let i = testStart; i < lines.length; i++) {
      const line = lines[i];
      testLines.push(line);
      
      if (line.includes('{')) {
        braceCount += (line.match(/\{/g) || []).length;
        inTest = true;
      }
      if (line.includes('}')) {
        braceCount -= (line.match(/\}/g) || []).length;
      }
      
      if (inTest && braceCount === 0) {
        break;
      }
    }
    
    return testLines.join('\n');
  }

  replaceTestFunction(testContent, testTitle, newTestCode) {
    const lines = testContent.split('\n');
    const testStart = lines.findIndex(line => 
      line.includes('test(') && line.includes(testTitle)
    );
    
    if (testStart === -1) return testContent;
    
    let braceCount = 0;
    let inTest = false;
    let testEnd = testStart;
    
    for (let i = testStart; i < lines.length; i++) {
      const line = lines[i];
      
      if (line.includes('{')) {
        braceCount += (line.match(/\{/g) || []).length;
        inTest = true;
      }
      if (line.includes('}')) {
        braceCount -= (line.match(/\}/g) || []).length;
      }
      
      if (inTest && braceCount === 0) {
        testEnd = i;
        break;
      }
    }
    
    const beforeTest = lines.slice(0, testStart);
    const afterTest = lines.slice(testEnd + 1);
    
    return [
      ...beforeTest,
      newTestCode,
      ...afterTest
    ].join('\n');
  }

  async backupTest(testFile) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = path.basename(testFile);
    const backupPath = path.join(this.backupDir, `${fileName}.${timestamp}.bak`);
    
    const content = await fs.readFile(testFile, 'utf8');
    await fs.writeFile(backupPath, content);
    
    console.log(`Test backed up to: ${backupPath}`);
  }

  async verifyFix(testFile, testTitle) {
    const startTime = Date.now();
    try {
      console.log(`   🔍 Running verification: npx playwright test --grep "${testTitle}"`);
      
      const result = execSync(`npx playwright test "${testFile}" --grep "${testTitle}"`, {
        stdio: 'pipe',
        cwd: path.join(__dirname, '..'),
        timeout: 60000 // 60 second timeout
      });
      
      const duration = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(`   ⚡ Verification completed in ${duration}s`);
      console.log(`   📋 Test output: ${result.toString().slice(-200)}...`);
      
      return { success: true };
    } catch (error) {
      const duration = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(`   ❌ Verification failed after ${duration}s`);
      console.log(`   📋 Error output: ${error.stdout?.toString().slice(-300) || 'No stdout'}`);
      console.log(`   🚨 Error message: ${error.message.slice(0, 200)}...`);
      
      return { 
        success: false, 
        error: error.message,
        stdout: error.stdout?.toString(),
        stderr: error.stderr?.toString()
      };
    }
  }

  logHealing(failure, healedCode, verificationResult) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      testTitle: failure.title,
      originalError: failure.error,
      healedCode: healedCode,
      success: verificationResult.success,
      verificationError: verificationResult.error || null
    };
    
    this.healingLog.push(logEntry);
    
    // Save log to file
    const logPath = path.join(__dirname, '..', 'healing-log.json');
    fs.writeFile(logPath, JSON.stringify(this.healingLog, null, 2));
  }
}

module.exports = TestHealer;