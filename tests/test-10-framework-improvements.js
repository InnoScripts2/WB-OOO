const { TestFramework } = require('./test-framework');

async function runTest10() {
    const tf = new TestFramework();

    tf.test('TestFramework: trackModule добавляет модули в покрытие', () => {
        tf.trackModule('module1');
        tf.trackModule('module2');
        tf.trackModule('module1');

        tf.assertEqual(tf.coverage.testedModules.length, 2, 'Дубликаты не должны добавляться');
    });

    tf.test('TestFramework: trackFunction добавляет функции в покрытие', () => {
        tf.trackFunction('function1');
        tf.trackFunction('function2');
        tf.trackFunction('function1');

        tf.assertEqual(tf.coverage.testedFunctions.length, 2);
    });

    tf.test('TestFramework: assertions увеличивают счётчик', () => {
        const initialCount = tf.coverage.assertions;

        tf.assertEqual(1, 1);
        tf.assertTrue(true);
        tf.assertFalse(false);

        const finalCount = tf.coverage.assertions;
        tf.assertTrue(finalCount > initialCount);
    });

    tf.test('TestFramework: runWithPerformance замеряет время выполнения', async () => {
        const result = await tf.runWithPerformance('test performance', async () => {
            await new Promise(resolve => setTimeout(resolve, 50));
        });

        tf.assertTrue(result.success);
        tf.assertTrue(result.duration >= 50);
    });

    tf.test('TestFramework: performanceMetrics собирают данные', async () => {
        await tf.runWithPerformance('fast test', async () => {
            return true;
        });

        await tf.runWithPerformance('slow test', async () => {
            await new Promise(resolve => setTimeout(resolve, 150));
        });

        tf.assertTrue(tf.performanceMetrics.length >= 2);

        const slowTests = tf.performanceMetrics.filter(m => m.duration > 100);
        tf.assertTrue(slowTests.length > 0);
    });

    await tf.run();
}

runTest10();
