#!/usr/bin/env node

const TestHealer = require('./test-healer');

async function main() {
  console.log('🔧 Auto-Heal Test Pack - Starting healing process...\n');
  
  const healer = new TestHealer();
  
  try {
    // Initialize the healer
    await healer.initialize();
    
    // Run tests to identify failures
    console.log('📋 Running initial test suite...');
    const testResults = await healer.runTests();
    
    if (testResults.success) {
      console.log('✅ All tests are passing! No healing needed.');
      return;
    }
    
    console.log(`❌ Found ${testResults.failures.length} failing test(s):`);
    testResults.failures.forEach((failure, index) => {
      console.log(`  ${index + 1}. ${failure.title}`);
      console.log(`     Error: ${failure.error.substring(0, 100)}...`);
    });
    
    // Heal the failing tests
    console.log('\n🩹 Starting test healing process...');
    const healingResults = await healer.healFailingTests(testResults.failures);
    
    // Report results
    const successfulHeals = healingResults.filter(r => r.success);
    const failedHeals = healingResults.filter(r => !r.success);
    
    console.log('\n📊 Healing Results:');
    console.log(`✅ Successfully healed: ${successfulHeals.length} test(s)`);
    console.log(`❌ Failed to heal: ${failedHeals.length} test(s)`);
    
    if (successfulHeals.length > 0) {
      console.log('\n✅ Successfully healed tests:');
      successfulHeals.forEach(result => {
        console.log(`  - ${result.testTitle}`);
        if (result.changes) {
          console.log(`    UI changes: +${result.changes.addedCount} -${result.changes.removedCount} ~${result.changes.modifiedCount}`);
        }
      });
    }
    
    if (failedHeals.length > 0) {
      console.log('\n❌ Tests that could not be healed:');
      failedHeals.forEach(result => {
        console.log(`  - ${result.testTitle}`);
        console.log(`    Error: ${result.error || result.originalError}`);
      });
    }
    
    // Run tests again to verify all fixes
    if (successfulHeals.length > 0) {
      console.log('\n🔄 Running tests again to verify fixes...');
      const finalResults = await healer.runTests();
      
      if (finalResults.success) {
        console.log('🎉 All tests are now passing! Healing process complete.');
      } else {
        console.log(`⚠️  ${finalResults.failures.length} test(s) still failing after healing.`);
      }
    }
    
  } catch (error) {
    console.error('💥 Healing process failed:', error.message);
    process.exit(1);
  }
}

// Handle command line arguments
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Auto-Heal Test Pack

Usage: node src/heal-tests.js [options]

Options:
  --help, -h     Show this help message
  --model MODEL  Specify Ollama model to use (default: llama3.2)

This tool automatically detects failing Playwright tests and attempts to heal them
using AI-powered analysis of UI changes and error messages.

Examples:
  node src/heal-tests.js
  node src/heal-tests.js --model codellama
`);
  process.exit(0);
}

// Check for model specification
const modelIndex = process.argv.findIndex(arg => arg === '--model');
if (modelIndex !== -1 && process.argv[modelIndex + 1]) {
  process.env.OLLAMA_MODEL = process.argv[modelIndex + 1];
}

main().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});