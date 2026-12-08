const order = require("../models/order-model");
const Book = require("../models/book-model");

const getAllOrders = async (req, res) => {
  try {
    const orders = await order.find();
    res.json(orders);
  } catch (e) {
    res.status(500).json({
      message: e.message,
    });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const myOrders = await order.find({ userId: req.user.id });
    res.json(myOrders);
  } catch (e) {
    res.status(500).json({
      message: e.message,
    });
  }
};
module.exports = { getAllOrders, getMyOrders };
