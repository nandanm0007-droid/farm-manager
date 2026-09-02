#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔍 Farm Manager - Setup Diagnostic Tool\n');
console.log('='.repeat(50));

const checks = [];

// Check 1: Node.js
console.log('\n1️⃣  Checking Node.js...');
try {
  const nodeVersion = execSync('node --version').toString().trim();
  const major = parseInt(nodeVersion.slice(1).split('.')[0]);
  if (major >= 20) {
    console.log(`✅ Node.js ${nodeVersion} (Good!)`);
    checks.push(true);
  } else {
    console.log(`❌ Node.js ${nodeVersion} - Need v20 or higher`);
    console.log('   Download from: https://nodejs.org/');
    checks.push(false);
  }
} catch (e) {
  console.log('❌ Node.js not found');
  checks.push(false);
}

// Check 2: .env file
console.log('\n2️⃣  Checking .env file...');
if (fs.existsSync('.env')) {
  const envContent = fs.readFileSync('.env', 'utf8');
  if (envContent.includes('DATABASE_URL=')) {
    if (envContent.includes('your-') || envContent === 'DATABASE_URL=') {
      console.log('⚠️  .env exists but DATABASE_URL needs to be set');
      console.log('   Get your database URL from https://neon.tech');
      checks.push(false);
    } else {
      console.log('✅ .env file exists with DATABASE_URL');
      checks.push(true);
    }
  } else {
    console.log('⚠️  .env exists but missing DATABASE_URL');
    checks.push(false);
  }
} else {
  console.log('❌ .env file not found');
  console.log('   Run: cp .env.example .env');
  checks.push(false);
}

// Check 3: node_modules
console.log('\n3️⃣  Checking node_modules...');
if (fs.existsSync('node_modules')) {
  console.log('✅ node_modules exists');
  checks.push(true);
} else {
  console.log('❌ node_modules not found');
  console.log('   Run: npm install');
  checks.push(false);
}

// Check 4: package.json
console.log('\n4️⃣  Checking package.json...');
if (fs.existsSync('package.json')) {
  console.log('✅ package.json exists');
  checks.push(true);
} else {
  console.log('❌ package.json not found');
  console.log('   Make sure you are in the project root directory');
  checks.push(false);
}

// Check 5: Schema file
console.log('\n5️⃣  Checking database schema...');
if (fs.existsSync('src/db/schema.ts')) {
  console.log('✅ schema.ts exists');
  checks.push(true);
} else {
  console.log('❌ src/db/schema.ts not found');
  checks.push(false);
}

// Summary
console.log('\n' + '='.repeat(50));
const passed = checks.filter(c => c).length;
const total = checks.length;
console.log(`\n📊 Results: ${passed}/${total} checks passed\n`);

if (passed === total) {
  console.log('🎉 All checks passed! Try running: npm run dev');
} else {
  console.log('⚠️  Some checks failed. Fix the issues above.');
  console.log('\n📖 See TROUBLESHOOTING.md for detailed solutions.');
}
