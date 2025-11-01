const WBAPI = require("./API/WBAPI")
const Cabinets = require("./Cabinets")
const Models = require("../models/db_models")
const { Op } = require("sequelize")
const WbContent = require("./WbContent")

class WbOrders {

    static async getOrders({ filters }) {
        let {supplierStatus=[], wbStatus=[], printStatus=[]} = filters
        let where = {}
        if (supplierStatus.length) where.supplierStatus = {[Op.in]: supplierStatus}
        if (wbStatus.length) where.wbStatus = {[Op.in]: wbStatus}
        if (printStatus.length) where.printStatus = {[Op.in]: printStatus}
        let orders = await Models.WbOrder.findAll({where, attributes: [
            'id', 
            'nmId', 
            'article', 
            'printStatus', 
            'printStatusUpdatedAt', 
            'supplierStatus', 
            'wbStatus', 
            'supplyScanDt', 
            'createdAt', 
            'updatedAt', 
            'shopName', 
            'shipmentName',
            'supplyId',
        ]});
        let categories = await WbContent.getCategories()
        for (let order of orders) order.dataValues.category = categories[order.nmId]
        return orders
    }

    static async updateOrders({ updateData }) {
        let result = []
        for (let order of updateData) {
            if (!order.id) throw new Error(`Не указано ID сборочного задания`)
            let curOrder = await Models.WbOrder.findOne({where: { id: order.id }})
            if (!curOrder) throw new Error(`Сборочное задание с ID ${order.id} не найдено`)
            if (order.hasOwnProperty('printStatus')) order.printStatusUpdatedAt = new Date()
            if (order.hasOwnProperty('canvasesQuantity')) order.canvasesQuantityUpdatedAt = new Date()
            for (let key in order) curOrder[key] = order[key]
            await curOrder.save()
            result.push(curOrder)
        }
        return result

    }

    static async updateOrdersFromApi() {
        let cabinets = await Cabinets.getCabinets()

        let promises = cabinets.map(cabinet => new Promise(async (resolve, reject) => {
            try {
                let token = cabinet.wb_token
                let orders = await WBAPI.getAllOrders({token})
                // console.log(orders)
                let statuses = await WBAPI.getOrderStatuses({token, orders: orders.map(order=>order.id)})
                // console.log(statuses)
                statuses = statuses.reduce((acc, order) => {
                    acc[order.id] = {supplierStatus: order.supplierStatus, wbStatus: order.wbStatus}
                    return acc
                }, {})

                let supplies = await WBAPI.getSupplies({token})
                supplies = supplies.reduce((acc, supply) => { acc[supply.id] = supply; return acc }, {})

                orders = orders.map(order => order = {
                    ...order, 
                    ...statuses[order.id], 
                    supplyScanDt: supplies?.[order.supplyId]?.scanDt, 
                    cabinetId: cabinet.id, 
                    shopName: cabinet.name,
                    shipmentName: supplies?.[order.supplyId]?.name,
                })
                let addResult = await Models.WbOrder.bulkCreate(orders, {
                    updateOnDuplicate: Object.keys(Models.WbOrder.getAttributes()).filter(f => ![
                                                                                                'id',
                                                                                                'printStatus',
                                                                                                'printStatusUpdatedAt',
                                                                                                'canvasesQuantity',
                                                                                                'canvasesQuantityUpdatedAt',
                                                                                                ].includes(f))
                })
                resolve(addResult)
            } catch (err) {
                reject(err)
            }
        }))

        let results = await Promise.all(promises)
        console.log(`Refresh finished, updated ${[].concat(...results).length} orders`)
        return [].concat(...results).length
    }
}

module.exports = WbOrders