# Auto-Heal Test Pack

A self-healing Playwright test automation solution that uses LLM (via Ollama) to automatically adapt tests when UI changes occur.

## Features

- **🔧 Self-Healing Tests**: Automatically detects and fixes failing tests when UI changes
- **🤖 LLM Integration**: Uses Ollama to analyze UI changes and generate test fixes
- **📊 UI Change Detection**: Compares UI snapshots to identify structural changes
- **🔄 Automated Workflow**: Complete automation from test failure to fix verification
- **📝 Detailed Logging**: Comprehensive logging of healing process and changes

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Playwright    │    │   UI Analyzer   │    │  Ollama LLM     │
│   Test Suite    │───▶│   & Snapshot    │───▶│   Integration   │
│                 │    │   Comparison    │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Test Results   │    │  Change Delta   │    │  Healed Test    │
│   Analysis      │    │   Detection     │    │    Code         │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Prerequisites

1. **Node.js** (v16 or higher)
2. **Ollama** installed and running locally
3. **Python 3** (for serving the sample website)

### Install Ollama

https://github.com/ollama/ollama

```bash
# macOS
brew install ollama

# Start Ollama service
ollama serve

# Pull a model (choose one)
ollama pull llama3.2          # Recommended for general use
ollama pull codellama         # Better for code generation
ollama pull llama3.2:1b       # Lighter model for faster processing
```

## Quick Start

1. **Install Dependencies**
   ```bash
   npm install
   npx playwright install
   ```

2. **Start the Sample Website**
   ```bash
   npm run serve
   ```
   The website will be available at http://localhost:8080

3. **Run Initial Tests**
   ```bash
   npm test
   ```
   All tests should pass initially.

4. **Simulate UI Changes**
   ```bash
   # Replace the original website with the changed version
   cp sample-website/index-v2.html sample-website/index.html
   cp sample-website/script-v2.js sample-website/script.js
   ```

5. **Run Auto-Healing**
   ```bash
   npm run heal
   ```
   The system will detect failing tests and automatically fix them.

## Usage

### Basic Healing Command
```bash
node src/heal-tests.js
```

### With Custom Model
```bash
node src/heal-tests.js --model codellama
```

### Available Scripts
- `npm test` - Run Playwright tests
- `npm run test:headed` - Run tests in headed mode
- `npm run heal` - Run the auto-healing process
- `npm run serve` - Start the sample website server

## How It Works

### 1. Test Execution & Failure Detection
The system runs the Playwright test suite and captures any failures, including error messages and line numbers.

### 2. UI Snapshot Comparison
- Captures current UI state (HTML structure, elements, positions)
- Compares with previous snapshots to identify changes
- Categorizes changes as: added, removed, or modified elements

### 3. LLM Analysis & Code Generation
- Sends failure context and UI changes to Ollama
- LLM analyzes the changes and generates fixed test code
- Focuses on resilient selectors and proper assertions

### 4. Test Healing & Verification
- Backs up original test files
- Applies the generated fixes
- Verifies fixes by re-running the tests
- Logs the entire healing process

## Sample UI Changes Supported

The included sample demonstrates these types of changes:

| Original | Changed | Healing Strategy |
|----------|---------|------------------|
| `#main-title` | `#main-heading` | ID selector update |
| `#home-btn` | `#home-button` | ID selector update |  
| `#username` | `#user-name` | Input field ID change |
| `#registration-form` | `#signup-form` | Form ID change |
| `#users-display` | `#members-display` | List container change |
| Button text changes | Text-based selectors | Fallback to ID/class selectors |

## Configuration

### Ollama Configuration
Edit `src/ollama-client.js` to customize:
```javascript
this.baseURL = 'http://localhost:11434';  // Ollama server URL
this.model = 'llama3.2';                  // Default model
```

### Test Configuration
Edit `playwright.config.js` for Playwright settings:
```javascript
use: {
  baseURL: 'http://localhost:8080',       // Test target URL
  timeout: 30000,                         // Test timeout
  retries: 2,                            // Retry attempts
}
```

## Directory Structure

```
auto-heal-testpack/
├── sample-website/          # Sample web application
│   ├── index.html          # Original version
│   ├── index-v2.html       # Changed version (for testing)
│   ├── script.js           # Original JavaScript
│   ├── script-v2.js        # Changed JavaScript
│   └── styles.css          # Shared styles
├── src/                    # Core healing engine
│   ├── ollama-client.js    # LLM integration
│   ├── ui-analyzer.js      # UI change detection
│   ├── test-healer.js      # Main healing logic
│   └── heal-tests.js       # CLI interface
├── tests/                  # Playwright tests
│   └── sample-website.spec.js
├── ui-snapshots/           # UI state snapshots
├── test-backups/           # Test file backups
└── test-results/           # Test execution results
```

## Extending the System

### Adding New Test Patterns
1. Create new test files in the `tests/` directory
2. Follow Playwright best practices for selectors
3. Use descriptive test names for better LLM understanding

### Custom UI Analysis
Extend `UIAnalyzer` class to:
- Capture additional element properties
- Implement custom change detection logic
- Add domain-specific element categorization

### LLM Prompt Engineering
Modify prompts in `TestHealer.generateHealingPrompt()` to:
- Include domain-specific context
- Add custom selector preferences
- Implement application-specific healing strategies

## Troubleshooting

### Ollama Connection Issues
```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# Start Ollama if not running
ollama serve
```

### Test Healing Failures
1. Check `healing-log.json` for detailed error information
2. Review backed up test files in `test-backups/`
3. Verify UI snapshots in `ui-snapshots/` directory

### Performance Optimization
- Use lighter LLM models for faster processing
- Reduce UI snapshot detail for large applications
- Implement selective test healing based on change scope

## Contributing

1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Acknowledgments

- Built with [Playwright](https://playwright.dev/) for browser automation
- Powered by [Ollama](https://ollama.ai/) for local LLM inference
- Inspired by the need for resilient test automation in dynamic UIs