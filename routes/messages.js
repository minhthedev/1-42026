let express = require('express');
let router = express.Router();
let { CheckLogin } = require('../utils/authHandler');
let messageModel = require('../schemas/messages');
let { uploadImage } = require('../utils/uploadHandler');

// GET / - Lấy tin nhắn cuối cùng của mỗi user mà user hiện tại đã nhắn tin (hoặc nhận)
router.get('/', CheckLogin, async function (req, res, next) {
    try {
        let currentUserId = req.user._id;

        // Aggregate để lấy tin nhắn cuối cùng của mỗi cuộc hội thoại
        let lastMessages = await messageModel.aggregate([
            {
                // Lọc tất cả message liên quan đến user hiện tại
                $match: {
                    $or: [
                        { from: currentUserId },
                        { to: currentUserId }
                    ]
                }
            },
            {
                // Tạo field "partner" - người kia trong cuộc hội thoại
                $addFields: {
                    partner: {
                        $cond: {
                            if: { $eq: ["$from", currentUserId] },
                            then: "$to",
                            else: "$from"
                        }
                    }
                }
            },
            {
                // Sắp xếp theo thời gian mới nhất trước
                $sort: { createdAt: -1 }
            },
            {
                // Nhóm theo partner, lấy tin nhắn đầu tiên (mới nhất) của mỗi partner
                $group: {
                    _id: "$partner",
                    lastMessage: { $first: "$$ROOT" }
                }
            },
            {
                // Đưa các field của lastMessage ra ngoài
                $replaceRoot: { newRoot: "$lastMessage" }
            },
            {
                // Populate from và to
                $lookup: {
                    from: "users",
                    localField: "from",
                    foreignField: "_id",
                    as: "from"
                }
            },
            { $unwind: "$from" },
            {
                $lookup: {
                    from: "users",
                    localField: "to",
                    foreignField: "_id",
                    as: "to"
                }
            },
            { $unwind: "$to" },
            {
                // Sắp xếp lại theo thời gian mới nhất
                $sort: { createdAt: -1 }
            }
        ]);

        res.send(lastMessages);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// GET /:userID - Lấy toàn bộ tin nhắn giữa user hiện tại và userID
router.get('/:userID', CheckLogin, async function (req, res, next) {
    try {
        let currentUserId = req.user._id;
        let targetUserId = req.params.userID;

        let messages = await messageModel.find({
            $or: [
                { from: currentUserId, to: targetUserId },
                { from: targetUserId, to: currentUserId }
            ]
        })
            .populate('from', 'username email avatarUrl fullName')
            .populate('to', 'username email avatarUrl fullName')
            .sort({ createdAt: 1 }); // Sắp xếp từ cũ -> mới

        res.send(messages);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// POST / - Gửi tin nhắn (text hoặc file)
router.post('/', CheckLogin, uploadImage.single('file'), async function (req, res, next) {
    try {
        let currentUserId = req.user._id;
        let { to, text } = req.body;

        if (!to) {
            return res.status(400).send({ message: "to (userID nguoi nhan) la bat buoc" });
        }

        let messageContent;

        if (req.file) {
            // Nếu có file đính kèm -> type = "file", text = path dẫn đến file
            messageContent = {
                type: "file",
                text: req.file.path
            };
        } else {
            // Nếu không có file -> type = "text", text = nội dung gửi
            if (!text || text.trim() === '') {
                return res.status(400).send({ message: "text khong duoc de trong khi khong co file" });
            }
            messageContent = {
                type: "text",
                text: text.trim()
            };
        }

        let newMessage = new messageModel({
            from: currentUserId,
            to: to,
            messageContent: messageContent
        });

        await newMessage.save();
        await newMessage.populate('from', 'username email avatarUrl fullName');
        await newMessage.populate('to', 'username email avatarUrl fullName');

        res.status(201).send(newMessage);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

module.exports = router;
