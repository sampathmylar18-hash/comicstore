const razorpayInstance = require("../utils/razorpay");
const crypto = require("crypto");
const order = require("../models/order-model");
const Book = require("../models/book-model");

const createRazorpayOrder = async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "cart is empty" });
    }

    let total = 0;
    for (const item of items) {
      const book = await Book.findById(item.bookId);
      if (!book || !Number.isInteger(item.quantity) || item.quantity <= 0)
        return res.status(400).json({ message: "Invalid cart" });
      total += book.price * item.quantity;
    }
    const razorpayOrder = await razorpayInstance.orders.create({
      amount: Math.round(total * 100),
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    });

    res.status(200).json(razorpayOrder);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "failed to create Razorpay order" });
  }
};

//----------------------------------------

const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      items,
    } = req.body;

    // Step 1: rebuild the signature ourselves, using the SAME data + our secret key
    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    // Step 2: compare it to what Razorpay/the frontend sent us
    if (generatedSignature !== razorpay_signature) {
      return res.status(400).json({ message: "payment verification failed" });
    }

    if (await order.findOne({ paymentId: razorpay_payment_id })) {
      return res.status(409).json({ message: "payment already processed" });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "cart is empty" });
    }
    // Step 3: signature matches — payment is genuine. Now check + decrement stock
    let total = 0;
    const verifiedItems = [];
    for (const item of items) {
      const book = await Book.findById(item.bookId);

      if (!book) {
        return res
          .status(404)
          .json({ message: `book not found : ${item.title}` });
      }
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        return res.status(400).json({ message: "invalid quantity" });
      }
      if (book.stock < item.quantity) {
        return res.status(400).json({
          message: `not enough stock for "${book.title}".only ${book.stock} left`,
        });
      }
      total += book.price * item.quantity;
      verifiedItems.push({
        bookId: book._id,
        title: book.title,
        price: book.price,
        quantity: item.quantity,
        image: book.image,
      });
    }

    const rzpOrder = await razorpayInstance.orders.fetch(razorpay_order_id);
    if (rzpOrder.amount !== Math.round(total * 100)) {
      return res.status(400).json({ message: "amount mismatch" });
    }

    const newOrder = await order.create({
      items: verifiedItems,
      totalAmount: total,
      userId: req.user.id,
      status: "paid",
      paymentId: razorpay_payment_id,
    });

    for (const item of verifiedItems) {
      await Book.findByIdAndUpdate(item.bookId, {
        $inc: { stock: -item.quantity },
      });
    }
    // Step 4: create the actual order in our own database

    res.status(200).json(newOrder);
  } catch (e) {
    if (e.code === 11000) {
      return res.status(409).json({ message: "payment already processed" });
    }
    console.error(e);
    res.status(500).json({ message: "payment verifcation error" });
  }
};
module.exports = { createRazorpayOrder, verifyPayment };
