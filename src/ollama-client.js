const axios = require('axios');

class OllamaClient {
  constructor(baseURL = 'http://localhost:11434') {
    this.baseURL = baseURL;
    this.model = 'llama3.2:latest'; // Use available model, can be configured
  }

  async chat(messages, options = {}) {
    try {
      const response = await axios.post(`${this.baseURL}/api/chat`, {
        model: this.model,
        messages: messages,
        stream: false,
        ...options
      });
      
      return response.data.message.content;
    } catch (error) {
      console.error('Ollama API error:', error.message);
      throw new Error(`Failed to communicate with Ollama: ${error.message}`);
    }
  }

  async generateTestCode(prompt, context = {}) {
    console.log(`   🔗 Making API call to Ollama (${this.model})...`);
    const startTime = Date.now();
    
    const messages = [
      {
        role: 'system',
        content: `You are an expert Playwright test automation engineer. Your task is to generate or fix Playwright test code based on UI changes and failing tests.

Key requirements:
1. Generate valid Playwright test code using modern async/await syntax
2. Use proper selectors that are resilient to minor UI changes
3. Include proper assertions using expect()
4. Follow the existing test patterns and naming conventions
5. Handle dynamic content and timing issues appropriately
6. CRITICAL: Return ONLY the JavaScript test function code without markdown blocks, explanations, or formatting
7. NO backtick code blocks or any markdown formatting
8. Return raw JavaScript code that can be directly inserted into the test file

Always use these Playwright patterns:
- await page.goto('/') for navigation  
- await page.locator('selector') for element selection
- await page.click('selector') for clicks
- await page.fill('selector', 'text') for input
- await expect(page.locator('selector')).toBeVisible() for visibility checks
- await expect(page.locator('selector')).toHaveText('text') for text checks

IMPORTANT: Your response must be ONLY the JavaScript test function code. No markdown, no explanations, no code blocks. Just plain JavaScript that starts with 'test(' and ends with '});'. 

CRITICAL: Always include the test name in quotes as the first parameter, like: test('test name goes here', async ({ page }) => { ... });`
      },
      {
        role: 'user',
        content: prompt
      }
    ];

    const result = await this.chat(messages);
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`   ⚡ LLM response received in ${duration}s`);
    
    return result;
  }

  async analyzeUIChanges(oldHTML, newHTML, failingTest) {
    const prompt = `Analyze the UI changes between the old and new HTML and suggest how to fix the failing test.

OLD HTML:
${oldHTML}

NEW HTML:
${newHTML}

FAILING TEST:
${failingTest}

Please identify:
1. What elements have changed (IDs, classes, structure)
2. What selectors need to be updated
3. What new assertions might be needed
4. Provide the updated test code

Focus on the specific failing test and provide a complete, working test function.`;

    return await this.generateTestCode(prompt);
  }

  async setModel(modelName) {
    this.model = modelName;
  }

  async listModels() {
    try {
      const response = await axios.get(`${this.baseURL}/api/tags`);
      return response.data.models || [];
    } catch (error) {
      console.error('Failed to list models:', error.message);
      return [];
    }
  }

  async checkConnection() {
    try {
      await axios.get(`${this.baseURL}/api/tags`);
      return true;
    } catch (error) {
      console.error('Ollama connection failed:', error.message);
      return false;
    }
  }
}

module.exports = OllamaClient;