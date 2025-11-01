const { Router } = require('express');
const WbOrders = require('../controllers/WbOrders');
const ordersRouter = new Router();

ordersRouter.get('/refresh', async (req, res) => {
    console.log('Start to refresh orders')
    try {
        return res.status(200).json({orders: await WbOrders.updateOrdersFromApi({})})
    } catch (err) {
        return res.status(500).json({error: err.message})
    }
})

ordersRouter.post('/list', async (req, res) => {
    console.log('Start to get orders list')
    console.log(req.body)
    try {
        return res.status(200).json({orders: await WbOrders.getOrders(req.body)})
    } catch (err) {
        return res.status(500).json({error: err.message})
    }
})

ordersRouter.post('/update', async (req, res) => {
    console.log(req.body)
    try {
        return res.status(200).json({result: await WbOrders.updateOrders(req.body)})
    } catch (err) {
        return res.status(500).json({error: err.message})
    }
})

module.exports = ordersRouter;