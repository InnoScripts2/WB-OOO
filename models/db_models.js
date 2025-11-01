const sequelize = require('../helpers/db');
const { DataTypes } = require('sequelize');


const Cabinet = sequelize.define('cabinet', {
        id: { type: DataTypes.INTEGER, primaryKey: true, unique: true, autoIncrement: true },
        name: { type: DataTypes.STRING, unique: true, allowNull: false },
        wb_token: { type: DataTypes.TEXT },
        deleted: { type: DataTypes.BOOLEAN, defaultValue: false }
});

const WbContent = sequelize.define('wb_content', {
    nmID: { type: DataTypes.STRING, primaryKey: true, unique: true, allowNull: false },
    imtID: { type: DataTypes.STRING },
    nmUUID: { type: DataTypes.STRING },
    subjectID: { type: DataTypes.STRING },
    vendorCode: { type: DataTypes.STRING },
    subjectName: { type: DataTypes.STRING },
    brand: { type: DataTypes.STRING },
    title: { type: DataTypes.STRING },
    photos: { type: DataTypes.ARRAY(DataTypes.JSONB), defaultValue: [] },
    video: { type: DataTypes.STRING },
    dimensions: { type: DataTypes.JSONB },
    characteristics: { type: DataTypes.ARRAY(DataTypes.JSONB), defaultValue: [] },
    sizes: { type: DataTypes.ARRAY(DataTypes.JSONB), defaultValue: [] },
    tags: { type: DataTypes.ARRAY(DataTypes.JSONB), defaultValue: [] },
    createdAt: { type: DataTypes.DATE },
    updatedAt: { type: DataTypes.DATE },
})

const WbOrder = sequelize.define('wb_order', {
    id: { type: DataTypes.STRING, primaryKey: true, unique: true },
    createdAt: { type: DataTypes.DATE },
    nmId: { type: DataTypes.STRING },
    article: { type: DataTypes.STRING },
    supplyId: { type: DataTypes.STRING },
    supplyScanDt: {  type: DataTypes.DATE },
    supplierStatus: { type: DataTypes.STRING },
    wbStatus: { type: DataTypes.STRING },
    printStatus: { type: DataTypes.STRING, defaultValue: 'Новый' },
    printStatusUpdatedAt: { type: DataTypes.DATE },
    canvasesQuantity: {type: DataTypes.INTEGER },
    canvasesQuantityUpdatedAt: { type: DataTypes.DATE },

    address: { type: DataTypes.TEXT },
    scanPrice: { type: DataTypes.INTEGER },
    comment: { type: DataTypes.TEXT},
    deliveryType: { type: DataTypes.STRING },
    orderUid: { type: DataTypes.STRING },
    colorCode: { type: DataTypes.STRING },
    rid: { type: DataTypes.STRING },
    offices: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
    skus: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
    warehouseId: { type: DataTypes.STRING },
    chrtId: { type: DataTypes.STRING },
    price: { type: DataTypes.INTEGER },
    convertedPrice: { type: DataTypes.INTEGER },
    currencyCode: { type: DataTypes.STRING },
    convertedCurrencyCode: { type: DataTypes.STRING },
    cargoType: { type: DataTypes.STRING },
    isZeroOrder: { type: DataTypes.BOOLEAN, defaultValue: false },
    shipmentName: { type: DataTypes.STRING },
    shopName: { type: DataTypes.STRING },
});

const Goods = sequelize.define('goods', {
    group: { type: DataTypes.STRING },
    article: { type: DataTypes.STRING, unique: true, primaryKey: true, allowNull: false },
    wb_article: { type: DataTypes.STRING },
    canvasesQuantity: {type: DataTypes.INTEGER },
    printMode: { type: DataTypes.STRING },
    layoutNumber: { type: DataTypes.STRING },
    tube: { type: DataTypes.STRING },
    glue: { type: DataTypes.STRING },
    layoutByMarks: { type: DataTypes.STRING },
    color: { type: DataTypes.STRING },
    passesQuantity: { type: DataTypes.INTEGER },
})


Cabinet.hasMany(WbOrder)
WbOrder.belongsTo(Cabinet)

let Models = {
    Cabinet,
    WbOrder,
    WbContent,
    Goods,
}

module.exports = Models