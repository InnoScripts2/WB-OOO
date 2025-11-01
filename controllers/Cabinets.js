const WBAPI = require("./API/WBAPI")
const Models = require("../models/db_models")

class Cabinets {

    static async createCabinet({ cabinet }) {
        return await Models.Cabinet.bulkCreate([cabinet], {ignoreDuplicates: true})
    }

    static async getCabinets() {
        return await Models.Cabinet.findAll({where: {deleted: false}})

    }

    static async getCabinet({ name }) {
        return await Models.Cabinet.findOne({ where: { name } })
    }

    static async updateCabinet({ cabinet }) {
        let cabinetToUpdate = await Models.Cabinet.findOne({ where: { name: cabinet.name } })
        cabinetToUpdate.wb_token = cabinet.wb_token
        await cabinetToUpdate.save()
        return cabinetToUpdate
    }


}

module.exports = Cabinets