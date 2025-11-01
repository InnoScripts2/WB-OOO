const { Router } = require('express');
const WbContent = require('../controllers/WbContent')
const contentRouter = new Router();

contentRouter.get('/refresh', async (req, res) => {
    console.log('Start to refresh content')
    try {
        return res.status(200).json({content: await WbContent.updateContentFromApi({})})
    } catch (err) {
        return res.status(500).json({error: err.message})
    }
})

module.exports = contentRouter;