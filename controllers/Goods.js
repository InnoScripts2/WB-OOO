const WBAPI = require("./API/WBAPI")
const Models = require("../models/db_models")

class Goods {
    static dict = {
        'Группа': 'group',
        'Артикул': 'article',
        'Артикул ВБ': 'wb_article',
        'Кол-во полотен': 'canvasesQuantity',
        'Print mode': 'printMode',
        'Номер макета': 'layoutNumber',
        'Тубус': 'tube',
        'Клей': 'glue',
        'Макет по меткам': 'layoutByMarks',
        'Цветность': 'color',
        'Кол-во проходов печати': 'passesQuantity',
    }

    static reverseDict = Object.entries(this.dict).reduce((acc, [key, value]) => {
        acc[value] = key
        return acc
    }, {})

    static async getGoods(articles=[]) {
        let result = await Models.Goods.findAll({
            where: articles.length ? { wb_article: {[Op.in]: articles }} : {}
        })
        
        return result.map(good => {
            let newElem = {}
            for (let key in good.dataValues) {
                newElem[this.reverseDict[key]] = good[key]
            }
            return newElem
        })

    }

    static async updateGoods(dataToUpdate) {
        let translatedData = dataToUpdate.map(good => {
            let newElem = {}
            for (let key in good) {
                if (!this.dict[key]) throw new Error(`Unknown key: ${key}`)
                newElem[this.dict[key]] = good[key] || null
            }
            return newElem
        })
        console.log(translatedData)
        console.log(Object.keys(translatedData[0]).filter(f=>!Models.Goods.tableAttributes[f].primaryKey))

        // for (let key in translatedData[0]) console.log(Models.Goods.tableAttributes[key])
        return await Models.Goods.bulkCreate(translatedData, {
            updateOnDuplicate: Object.keys(translatedData[0]).filter(f=>!Models.Goods.tableAttributes[f].primaryKey)
        })
    }
}

module.exports = Goods