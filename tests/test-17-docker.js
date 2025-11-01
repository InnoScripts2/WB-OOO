const fs = require('fs');
const path = require('path');

console.log('\n🔍 DOCKER ARTIFACTS CHECK\n');

const projectRoot = path.resolve(__dirname, '..');
const dockerDir = path.join(projectRoot, 'docker');
const files = [
    path.join(dockerDir, 'Dockerfile'),
    path.join(dockerDir, '.dockerignore'),
    path.join(projectRoot, '.dockerignore'),
    path.join(dockerDir, 'docker-compose.yml')
];

let missing = [];

for (const f of files) {
    if (!fs.existsSync(f)) {
        missing.push(f);
    }
}

if (missing.length === 0) {
    console.log('✅ PASS: Docker artifacts present');
    process.exit(0);
} else {
    console.error('❌ FAIL: Missing Docker artifacts:');
    missing.forEach(m => console.error('  - ' + m));
    process.exit(2);
}
