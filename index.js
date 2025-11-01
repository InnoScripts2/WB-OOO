const express = require('express');
const cron = require('node-cron');
const sequelize = require('./helpers/db');
const bodyParser = require('body-parser');
const ordersRouter = require('./routes/orders');
const cabinetsRouter = require('./routes/cabinets');
const contentRouter = require('./routes/content');
const goodsRouter = require('./routes/goods');
const dotenv = require('dotenv');
const WbOrders = require('./controllers/WbOrders');
const WbContent = require('./controllers/WbContent');

dotenv.config()
const app = express();

app.use(bodyParser.json({ limit: '100mb' }));
app.use(bodyParser.urlencoded({ limit: '100mb', extended: true, parameterLimit: 100000 }));

app.use('/orders', ordersRouter);
app.use('/cabinets', cabinetsRouter);
app.use('/content', contentRouter)
app.use('/goods', goodsRouter)



const port = process.env.EXPRESS_PORT;
app.listen(port, () => {
    console.log(`Server started: http://localhost:${port}`);
});

sequelize.authenticate().then(() => {
    console.log(`${new Date().toLocaleString('ru')}: Connection has been established successfully.`);
    sequelize.sync();
}).catch(err => {
    console.error(`${new Date().toLocaleString('ru')}: Unable to connect to the database:`, err);
});

cron.schedule('*/5 * * * *', async () => {
    console.log('Start to refresh orders')
    try {
        await WbOrders.updateOrdersFromApi({})
    } catch (err) {
        console.log(err.message)
    }
});

cron.schedule('*/10 * * * *', async () => {
    console.log('Start to refresh content')
    try {
        await WbContent.updateContentFromApi({})
    } catch (err) {
        console.log(err.message)
    }
});