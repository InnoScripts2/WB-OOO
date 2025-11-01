const axios = require('axios');
const sleep = require('../../helpers/sleep');

class WBAPI {
    constructor(token) {
        this.headers = {
            Authorization: token,
            'Content-Type': 'application/json',
        };
    }

    static makeHeader(token) {
        return {
            headers: {
                Authorization: token,
                'Content-Type': 'application/json',
            }
        };
    }

    static async getContent({ token }) {
        let url = 'https://content-api.wildberries.ru/content/v2/get/cards/list'

        let limit = 100
        let finArr = []
        let attempts = 0
        let body = {
            settings: {
                cursor: { limit },
                filter: { withPhoto : -1 }
            }
        }
        while (true) {
            try {
                let response = await axios.post(url, body, this.makeHeader(token))
                finArr = finArr.concat(response.data.cards)
                console.log(`Выгружено товаров: ${finArr.length}`)
                if (response.data.cards.length < limit) break
                body.settings.cursor.nmID = response.data.cursor.nmID
                body.settings.cursor.updatedAt = response.data.cursor.updatedAt
                // break
            } catch (err) {
                attempts++
                if (attempts > 10) throw new Error(`getContent error - ${err}`)
                console.log(`getContent error - ${err}`)
                await sleep({ms: 60*1000})
            }
        }
        return finArr
    }

    async getReportsList() {
        let url = 'https://seller-weekly-report.wildberries.ru/ns/reports/seller-wb-balance/api/v1/reports-weekly'

        let limit = 10
        let skip = 0
        let type = 6

        let finArr = []
        let tryes = 0
        while (true) {
            tryes++
            try {
                let response = await axios.get(`${url}?limit=${limit}&skip=${skip}&type=${type}`, { headers: this.headers })
                finArr = finArr.concat(response.data.data.reports)
                console.log(finArr.length)
                if (response.data.data.reports.length == limit) skip += limit
                else return finArr
            } catch (err) {
                console.log(err.response)
                if (tryes > 10) throw err
            }
        }
    }
    
    async getOneReport(id) {
        let url = `https://seller-weekly-report.wildberries.ru/ns/reports/seller-wb-balance/api/v1/reports-weekly/${id}/details/archived-excel`
        let tryes = 0
        while (true) {
            tryes++
            try {
                let response = await axios.get(url, {headers: this.headers})
                // console.log(response.data.data)
                return response.data.data
            } catch (err) {
                console.log(err.message)
                const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
                await sleep(60*1000);
                if (tryes > 10) return []//throw err
            }
        }
    }

    async getFinReportApi(startDate, endDate) {
        let baseUrl = 'https://statistics-api.wildberries.ru/api/v5/supplier/reportDetailByPeriod'
        let finArr = [];
        let status = 'continue';
        let rrdid = 0;
        let ext = async response => {
            finArr = finArr.concat(...response.data);
            console.log(`Выгружен очередной пул строк, всего строк выгружено ${finArr.length}`);
            rrdid = await response.data[response.data.length - 1].rrd_id;
        };
        while (status != 'end') {
            let limit = 100000;
            let query = `?dateFrom=${startDate}&dateTo=${endDate}&limit=${limit}&rrdid=${rrdid}`;
            try {
                let url = baseUrl + query;
                console.log(url);
                const response = await axios.get(url, { headers: this.headers });
                if (response.data == null) {
                    console.log(response.data);
                    console.log('now its empty');
                    status = 'end';
                } else if (response.data.length != limit) {
                    console.log('now its end');
                    await ext(response);
                    status = 'end';
                } else {
                    console.log('now its full');
                    await ext(response);
                    status = 'continue';
                }
            } catch (err) {
                console.log('Error! Wait 60s and try again.');
                console.log('getFinRep error:');
                console.log(err.message);
                const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
                await sleep(60 * 1000);
            }
        }
        return finArr;
    }

    static async getOrdersInSupply({ supplyId, token }) {
        let url = `https://marketplace-api.wildberries.ru/api/v3/supplies/${supplyId}/orders`
        let attemps = 0
        while (true) {
            try {
                let response = await axios.get(url, this.makeHeader(token));
                return response.data.orders
            } catch (err) {
                attemps++
                if (attemps > 10) throw new Error(`Error with getting orders in supply - ${err}`);
                console.log(token)
                console.log(`error ${supplyId}: ${err}`) 
                await sleep({ms: 60*1000})
            }
        }

    }

    static async setKiz({orderId, sgtins, token}) {
        let url = `https://marketplace-api.wildberries.ru/api/v3/orders/${orderId}/meta/sgtin`
        let tryes = 0
        while (true) {
            try {
                let response = await axios.put(url, {sgtins: [sgtins]}, this.makeHeader(token));
                console.log(response.status)
                console.log(response.data)
                return {ok: true}
            } catch(err) {
                tryes++
                console.log(err.message)
                console.log(`Error with KIZ setting - ${err}`)
                if (tryes > 3) throw err
            }
        }

    }

    static async getNewOrders({token}) {

    }

    static async getAllOrders({token, dateFrom, dateTo}) {
        let url = `https://marketplace-api.wildberries.ru/api/v3/orders`
        let attempts = 0
        let limit = 1000
        let next = 0
        let finArr = []
        while (true) {
            try {
                let response = await axios.get(url, {params: {limit, next}, ...this.makeHeader(token)})
                finArr = finArr.concat(response.data.orders)
                console.log(`finArr.length: ${finArr.length}, next: ${response.data.next}`)
                if (!response.data.next) break
                next = response.data.next 
            } catch (err) {
                attempts++
                if (attempts > 10) throw new Error(`getAllOrders error - ${err}`)
                console.log(`getAllOrders error - ${err}`)
                await sleep({ms: 60*1000})
            }
        }
        return finArr
    }

    static async getOrderStatuses({token, orders}) {
        let url = 'https://marketplace-api.wildberries.ru/api/v3/orders/status'
        let finArr = []
        let attempts = 0
        let page = 0
        let limit = 1000
        while (true) {
            try {
                let chunk = orders.slice(page*limit, (page+1)*limit)
                if (!chunk.length) break
                let response = await axios.post(url, {orders: chunk}, this.makeHeader(token))
                finArr = finArr.concat(response.data.orders)
                page++
            } catch (err) {
                attempts++
                if (attempts > 10) throw new Error(`getOrderStatuses error - ${err}`)
                console.log(`getOrderStatuses error - ${err}`)
                await sleep({ms: 60*1000})
            }

        }
        return finArr

        
    }

    static async getSupplies({token}) {
        let url = 'https://marketplace-api.wildberries.ru/api/v3/supplies'
        let limit = 500
        let next = 0
        let finArr = []
        let attempts = 0
        while (true) {
            try {
                let chunkUrl = `${url}?limit=${limit}&next=${next}`
                let response = await axios.get(chunkUrl, this.makeHeader(token));
                finArr = finArr.concat(response.data.supplies)
                next = response.data.next
                if (response.data.supplies.length == 0) break
            } catch (err) {
                attempts++
                if (attempts > 10) throw new Error(`getSupplies error - ${err}`)
                console.log(`getSupplies error - ${err}`)
                await sleep({ms: 60*1000})
            }
        }
        return finArr
    }

    async getOrdersBySupplyName({supplyName, token}) {
        let orders = await this.getOrdersInSupply(supplyName)
        if (orders.length) return orders 
        let supplies = await this.getSupplies()
        let supplyId
        for (let elem of supplies) {
            if (elem.name == supplyName) {
                supplyId = elem.id
                break
            }
        }
        if (!supplyId) throw new Error('Не найдена поставка по имени')
        orders = await this.getOrdersInSupply(supplyId)
        return orders
    }

    static async getOrdersStickers({orders, token}) {
        let parts = Math.floor((orders.length - 1) / 100) + 1;
        let result = [];
        let url =  `https://marketplace-api.wildberries.ru/api/v3/orders/stickers?type=zplv&width=40&height=30`
        for (let i = 0; i < parts; i++) {
            let chunk = orders.slice(i * 100, (i + 1) * 100).map(m => +m);
            let body = { orders: chunk };
            let attempts = 0
            while(true) {
                try {
                    let chunkResult = await axios.post(url, body, this.makeHeader(token));
                    result = result.concat(chunkResult.data.stickers);
                    break
                } catch (err) {
                    attempts++
                    if (attempts > 10) throw new Error(`Error with stickers getting - ${err}`);
                    console.log(`Error with stickers getting - ${err}`)
                    await sleep({ms: 60*1000})
                }
            }
            
        }
        return result;
    }
}

module.exports = WBAPI;