const { Router } = require('express');
const Goods = require('../controllers/Goods')
const goodsRouter = new Router();

goodsRouter.post('/list', async (req, res) => {
    console.log('Start to getting goods')
    try {
        return res.status(200).json({goods: await Goods.getGoods(req.body)})
    } catch (err) {
        return res.status(500).json({error: err.message})
    }
})

goodsRouter.post('/update', async (req, res) => {
    console.log('Start to refresh content')
    try {
        return res.status(200).json({goods: await Goods.updateGoods(req.body)})
    } catch (err) {
        return res.status(500).json({error: err.message})
    }
})
module.exports = goodsRouter;