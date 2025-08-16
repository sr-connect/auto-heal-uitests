const fs = require('fs').promises;
const path = require('path');
const cheerio = require('cheerio');
const { diff } = require('diff');

class UIAnalyzer {
  constructor() {
    this.snapshotsDir = path.join(__dirname, '..', 'ui-snapshots');
    this.ensureSnapshotsDir();
  }

  async ensureSnapshotsDir() {
    try {
      await fs.mkdir(this.snapshotsDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create snapshots directory:', error);
    }
  }

  async captureUISnapshot(page, testName) {
    try {
      // Capture HTML content
      const htmlContent = await page.content();
      
      // Capture screenshot
      const screenshotPath = path.join(this.snapshotsDir, `${testName}-screenshot.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });
      
      // Save HTML snapshot
      const htmlPath = path.join(this.snapshotsDir, `${testName}-snapshot.html`);
      await fs.writeFile(htmlPath, htmlContent);
      
      // Extract element information
      const elements = await this.extractElementInfo(page);
      const elementsPath = path.join(this.snapshotsDir, `${testName}-elements.json`);
      await fs.writeFile(elementsPath, JSON.stringify(elements, null, 2));
      
      return {
        html: htmlContent,
        screenshot: screenshotPath,
        elements: elements,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Failed to capture UI snapshot:', error);
      return null;
    }
  }

  async extractElementInfo(page) {
    return await page.evaluate(() => {
      const elements = [];
      
      // Get all interactive elements
      const interactiveSelectors = [
        'button', 'input', 'select', 'textarea', 'a[href]',
        '[onclick]', '[data-testid]', '[id]', '[class]'
      ];
      
      interactiveSelectors.forEach(selector => {
        const els = document.querySelectorAll(selector);
        els.forEach(el => {
          const rect = el.getBoundingClientRect();
          elements.push({
            tagName: el.tagName.toLowerCase(),
            id: el.id || null,
            className: el.className || null,
            textContent: el.textContent?.trim().substring(0, 100) || null,
            attributes: Array.from(el.attributes).reduce((acc, attr) => {
              acc[attr.name] = attr.value;
              return acc;
            }, {}),
            position: {
              x: rect.x,
              y: rect.y,
              width: rect.width,
              height: rect.height
            },
            visible: rect.width > 0 && rect.height > 0
          });
        });
      });
      
      return elements;
    });
  }

  async compareUISnapshots(oldSnapshot, newSnapshot) {
    const changes = {
      added: [],
      removed: [],
      modified: [],
      moved: []
    };
    
    if (!oldSnapshot || !newSnapshot) {
      return changes;
    }
    
    // Compare HTML structure
    const htmlDiff = diff.diffLines(oldSnapshot.html || '', newSnapshot.html || '');
    
    // Compare elements
    const oldElements = oldSnapshot.elements || [];
    const newElements = newSnapshot.elements || [];
    
    // Find added elements
    newElements.forEach(newEl => {
      const matching = oldElements.find(oldEl => 
        this.elementsMatch(oldEl, newEl)
      );
      if (!matching) {
        changes.added.push(newEl);
      }
    });
    
    // Find removed elements
    oldElements.forEach(oldEl => {
      const matching = newElements.find(newEl => 
        this.elementsMatch(oldEl, newEl)
      );
      if (!matching) {
        changes.removed.push(oldEl);
      }
    });
    
    // Find modified elements
    oldElements.forEach(oldEl => {
      const matching = newElements.find(newEl => 
        this.elementsMatch(oldEl, newEl)
      );
      if (matching && !this.elementsEqual(oldEl, matching)) {
        changes.modified.push({
          old: oldEl,
          new: matching
        });
      }
    });
    
    return {
      ...changes,
      htmlDiff: htmlDiff,
      summary: {
        totalChanges: changes.added.length + changes.removed.length + changes.modified.length,
        addedCount: changes.added.length,
        removedCount: changes.removed.length,
        modifiedCount: changes.modified.length
      }
    };
  }

  elementsMatch(el1, el2) {
    // Match by ID first
    if (el1.id && el2.id && el1.id === el2.id) {
      return true;
    }
    
    // Match by tag name and class
    if (el1.tagName === el2.tagName && 
        el1.className === el2.className && 
        el1.textContent === el2.textContent) {
      return true;
    }
    
    return false;
  }

  elementsEqual(el1, el2) {
    return JSON.stringify(el1) === JSON.stringify(el2);
  }

  async loadSnapshot(testName) {
    try {
      const htmlPath = path.join(this.snapshotsDir, `${testName}-snapshot.html`);
      const elementsPath = path.join(this.snapshotsDir, `${testName}-elements.json`);
      
      const html = await fs.readFile(htmlPath, 'utf8');
      const elements = JSON.parse(await fs.readFile(elementsPath, 'utf8'));
      
      return { html, elements };
    } catch (error) {
      console.log(`No existing snapshot found for ${testName}`);
      return null;
    }
  }

  async generateSelectorSuggestions(element) {
    const suggestions = [];
    
    // ID selector (most reliable)
    if (element.id) {
      suggestions.push(`#${element.id}`);
    }
    
    // Data attributes
    Object.keys(element.attributes).forEach(attr => {
      if (attr.startsWith('data-')) {
        suggestions.push(`[${attr}="${element.attributes[attr]}"]`);
      }
    });
    
    // Class selectors
    if (element.className) {
      const classes = element.className.split(' ').filter(c => c.trim());
      classes.forEach(cls => {
        suggestions.push(`.${cls}`);
      });
    }
    
    // Text-based selectors
    if (element.textContent && element.textContent.length < 50) {
      suggestions.push(`text="${element.textContent}"`);
      suggestions.push(`text=~/${element.textContent.split(' ')[0]}/`);
    }
    
    // Tag with attributes
    if (element.tagName === 'button' || element.tagName === 'input') {
      const type = element.attributes.type;
      if (type) {
        suggestions.push(`${element.tagName}[type="${type}"]`);
      }
    }
    
    return suggestions;
  }
}

module.exports = UIAnalyzer;