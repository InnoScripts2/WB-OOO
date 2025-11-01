const WBAPI = require("./API/WBAPI")
const Cabinets = require("./Cabinets")
const Models = require("../models/db_models")

class WbContent {

    static async getCategories() {
        let product = await Models.WbContent.findAll({attributes: ['nmID', 'subjectName']})
        return product.reduce((acc, product) => {
            acc[product.nmID] = product.subjectName
            return acc
        }, {})
    }

    static async updateContentFromApi() {
        let cabinets = await Cabinets.getCabinets()


        let promises = cabinets.map(cabinet => new Promise(async (resolve, reject) => {
            try {
                let token = cabinet.wb_token
                let content = await WBAPI.getContent({token})
                let addResult = await Models.WbContent.bulkCreate(content, {updateOnDuplicate: Object.keys(Models.WbContent.getAttributes()).filter(f => f != 'nmID')})
                resolve(addResult)
            } catch (err) {
                reject(err)
            }

        }))

        let results = await Promise.all(promises)
        console.log(`Refresh finished, updated ${[].concat(...results).length} products`)
        return [].concat(...results).length
    }
}

module.exports = WbContent