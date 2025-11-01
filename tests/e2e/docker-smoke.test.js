const axios = require('axios');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

async function smokeTest() {
    console.log('\n🚀 DOCKER SMOKE TEST\n');
    console.log('='.repeat(60));

    const tests = [
        { name: 'GET /', expected: 200, path: '/' },
        { name: 'GET /health', expected: 200, path: '/health' },
        { name: 'GET /health/full', expected: 200, path: '/health/full' },
        { name: 'GET /stats', expected: 200, path: '/stats' }
    ];

    let passed = 0;
    let failed = 0;

    for (const test of tests) {
        try {
            const response = await axios.get(`${BASE_URL}${test.path}`, {
                timeout: 5000
            });

            if (response.status === test.expected) {
                console.log(`✅ PASS: ${test.name} - Status ${response.status}`);
                passed++;
            } else {
                console.log(`❌ FAIL: ${test.name} - Expected ${test.expected}, got ${response.status}`);
                failed++;
            }
        } catch (error) {
            console.log(`❌ FAIL: ${test.name} - ${error.message}`);
            failed++;
        }
    }

    console.log('\n' + '='.repeat(60));
    console.log(`📊 ИТОГО: ${passed} passed, ${failed} failed`);
    console.log('='.repeat(60) + '\n');

    if (failed > 0) {
        process.exit(1);
    }
}

smokeTest();
