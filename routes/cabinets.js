const { Router } = require('express');
const Cabinets = require('../controllers/Cabinets');
const cabinetsRouter = new Router();

cabinetsRouter.get('/list', async (req, res) => {
    console.log(req.query)
    try {
        return res.status(200).json({cabinets: await Cabinets.getCabinets()})
    } catch (err) {
        return res.status(500).json({error: err.message})
    }
})

cabinetsRouter.post('/create', async (req, res) => {
    console.log(req.body)
    try {
        let { name, wb_token } = req.body
        if (!name) return res.status(400).json({ error: 'Bad request. name required' })
        if (!wb_token) return res.status(400).json({ error: 'Bad request. wb_token required' })
    
        let cabinet = await Cabinets.getCabinet({ name })
        if (cabinet) return res.status(400).json({ error: 'Cabinet already exists' })
        
        return res.status(200).json({ cabinet: await Cabinets.createCabinet({ cabinet: req.body }) })
    } catch (err) {
        return res.status(500).json({error: err.message})
    }
})

cabinetsRouter.post('/update', async (req, res) => {
    console.log(req.body)
    try {
        let { name, wb_token } = req.body
        if (!name) return res.status(400).json({ error: 'Bad request. name required' })
        if (!wb_token) return res.status(400).json({ error: 'Bad request. wb_token required' })
        let cabinet = await Cabinets.getCabinet({ name })
        if (!cabinet) return res.status(400).json({ error: `Cabinet with name ${name} not found` })
        return res.status(200).json({ cabinet: await Cabinets.updateCabinet({ cabinet: req.body }) })
    } catch (err) {
        return res.status(500).json({error: err.message})
    }
})

module.exports = cabinetsRouter;