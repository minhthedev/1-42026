const swaggerJsdoc = require('swagger-jsdoc');

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'NNPTUD-C4 API',
            version: '1.0.0',
            description: 'API documentation cho project NNPTUD-C4',
        },
        servers: [
            {
                url: 'http://localhost:3000',
                description: 'Development server',
            },
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                },
            },
            schemas: {
                // ── Auth ────────────────────────────────────────────
                RegisterBody: {
                    type: 'object',
                    required: ['username', 'password', 'email'],
                    properties: {
                        username: { type: 'string', example: 'alice' },
                        password: { type: 'string', example: 'Alice@123' },
                        email:    { type: 'string', example: 'alice@test.com' },
                    },
                },
                LoginBody: {
                    type: 'object',
                    required: ['username', 'password'],
                    properties: {
                        username: { type: 'string', example: 'alice' },
                        password: { type: 'string', example: 'Alice@123' },
                    },
                },
                // ── Message ─────────────────────────────────────────
                MessageContent: {
                    type: 'object',
                    properties: {
                        type: { type: 'string', enum: ['text', 'file'], example: 'text' },
                        text: { type: 'string', example: 'Xin chao!' },
                    },
                },
                Message: {
                    type: 'object',
                    properties: {
                        _id:            { type: 'string' },
                        from:           { type: 'object' },
                        to:             { type: 'object' },
                        messageContent: { $ref: '#/components/schemas/MessageContent' },
                        createdAt:      { type: 'string', format: 'date-time' },
                        updatedAt:      { type: 'string', format: 'date-time' },
                    },
                },
            },
        },
        // Áp dụng Bearer auth mặc định cho toàn bộ
        security: [{ bearerAuth: [] }],

        paths: {
            // ════════════════════════════════════════════════════════
            //  AUTH
            // ════════════════════════════════════════════════════════
            '/api/v1/auth/register': {
                post: {
                    tags: ['Auth'],
                    summary: 'Đăng ký tài khoản mới',
                    security: [],
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/RegisterBody' },
                            },
                        },
                    },
                    responses: {
                        200: { description: 'Đăng ký thành công, trả về cart của user mới' },
                        404: { description: 'Lỗi (username/email đã tồn tại)' },
                    },
                },
            },
            '/api/v1/auth/login': {
                post: {
                    tags: ['Auth'],
                    summary: 'Đăng nhập',
                    security: [],
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/LoginBody' },
                            },
                        },
                    },
                    responses: {
                        200: { description: 'Trả về JWT token' },
                        404: { description: 'Sai thông tin đăng nhập hoặc bị khoá' },
                    },
                },
            },
            '/api/v1/auth/me': {
                get: {
                    tags: ['Auth'],
                    summary: 'Lấy thông tin user hiện tại',
                    security: [{ bearerAuth: [] }],
                    responses: {
                        200: { description: 'Thông tin user đang đăng nhập' },
                        404: { description: 'Chưa đăng nhập' },
                    },
                },
            },
            '/api/v1/auth/logout': {
                post: {
                    tags: ['Auth'],
                    summary: 'Đăng xuất',
                    security: [{ bearerAuth: [] }],
                    responses: {
                        200: { description: 'Đăng xuất thành công' },
                    },
                },
            },
            '/api/v1/auth/forgotpassword': {
                post: {
                    tags: ['Auth'],
                    summary: 'Quên mật khẩu – gửi mail reset',
                    security: [],
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        email: { type: 'string', example: 'alice@test.com' },
                                    },
                                },
                            },
                        },
                    },
                    responses: { 200: { description: 'Gửi mail thành công' } },
                },
            },

            // ════════════════════════════════════════════════════════
            //  MESSAGES
            // ════════════════════════════════════════════════════════
            '/api/v1/messages': {
                get: {
                    tags: ['Messages'],
                    summary: 'Lấy tin nhắn cuối cùng của mỗi cuộc hội thoại',
                    description: 'Trả về danh sách tin nhắn mới nhất với mỗi user mà user hiện tại đã nhắn tin hoặc nhận tin.',
                    security: [{ bearerAuth: [] }],
                    responses: {
                        200: {
                            description: 'Danh sách tin nhắn cuối',
                            content: {
                                'application/json': {
                                    schema: {
                                        type: 'array',
                                        items: { $ref: '#/components/schemas/Message' },
                                    },
                                },
                            },
                        },
                        404: { description: 'Chưa đăng nhập' },
                    },
                },
                post: {
                    tags: ['Messages'],
                    summary: 'Gửi tin nhắn (text hoặc file)',
                    description: `
- Nếu gửi **text**: dùng \`Content-Type: application/json\`, truyền \`to\` và \`text\`
- Nếu gửi **file**: dùng \`Content-Type: multipart/form-data\`, truyền \`to\` và \`file\`
                    `,
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        required: true,
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    required: ['to', 'text'],
                                    properties: {
                                        to:   { type: 'string', description: '_id của người nhận', example: '660000000000000000000001' },
                                        text: { type: 'string', example: 'Xin chao Bob!' },
                                    },
                                },
                            },
                            'multipart/form-data': {
                                schema: {
                                    type: 'object',
                                    required: ['to', 'file'],
                                    properties: {
                                        to:   { type: 'string', description: '_id của người nhận' },
                                        file: { type: 'string', format: 'binary', description: 'File cần gửi' },
                                    },
                                },
                            },
                        },
                    },
                    responses: {
                        201: {
                            description: 'Gửi thành công',
                            content: {
                                'application/json': {
                                    schema: { $ref: '#/components/schemas/Message' },
                                },
                            },
                        },
                        400: { description: 'Thiếu trường bắt buộc' },
                        404: { description: 'Chưa đăng nhập' },
                    },
                },
            },
            '/api/v1/messages/{userID}': {
                get: {
                    tags: ['Messages'],
                    summary: 'Lấy toàn bộ tin nhắn giữa user hiện tại và userID',
                    description: 'Trả về tất cả tin nhắn (cả 2 chiều) giữa user đang đăng nhập và user có id là `userID`, sắp xếp từ cũ đến mới.',
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        {
                            name: 'userID',
                            in: 'path',
                            required: true,
                            description: '_id của user muốn xem hội thoại',
                            schema: { type: 'string', example: '660000000000000000000001' },
                        },
                    ],
                    responses: {
                        200: {
                            description: 'Danh sách tất cả tin nhắn',
                            content: {
                                'application/json': {
                                    schema: {
                                        type: 'array',
                                        items: { $ref: '#/components/schemas/Message' },
                                    },
                                },
                            },
                        },
                        404: { description: 'Chưa đăng nhập' },
                    },
                },
            },

            // ════════════════════════════════════════════════════════
            //  USERS
            // ════════════════════════════════════════════════════════
            '/api/v1/users': {
                get: {
                    tags: ['Users'],
                    summary: 'Lấy danh sách tất cả user',
                    security: [{ bearerAuth: [] }],
                    responses: { 200: { description: 'Danh sách users' } },
                },
            },
            '/api/v1/users/{id}': {
                get: {
                    tags: ['Users'],
                    summary: 'Lấy thông tin một user theo ID',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                    responses: { 200: { description: 'Thông tin user' } },
                },
                patch: {
                    tags: ['Users'],
                    summary: 'Cập nhật user',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                    requestBody: {
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        fullName:  { type: 'string' },
                                        avatarUrl: { type: 'string' },
                                        status:    { type: 'boolean' },
                                    },
                                },
                            },
                        },
                    },
                    responses: { 200: { description: 'Cập nhật thành công' } },
                },
                delete: {
                    tags: ['Users'],
                    summary: 'Xoá user (soft delete)',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                    responses: { 200: { description: 'Xoá thành công' } },
                },
            },

            // ════════════════════════════════════════════════════════
            //  PRODUCTS
            // ════════════════════════════════════════════════════════
            '/api/v1/products': {
                get: {
                    tags: ['Products'],
                    summary: 'Lấy danh sách sản phẩm',
                    security: [],
                    responses: { 200: { description: 'Danh sách products' } },
                },
                post: {
                    tags: ['Products'],
                    summary: 'Tạo sản phẩm mới',
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    required: ['sku', 'title', 'price', 'category'],
                                    properties: {
                                        sku:         { type: 'string', example: 'SKU001' },
                                        title:       { type: 'string', example: 'iPhone 15' },
                                        price:       { type: 'number', example: 29000000 },
                                        description: { type: 'string', example: 'Mô tả sản phẩm' },
                                        category:    { type: 'string', example: '660000000000000000000001' },
                                    },
                                },
                            },
                        },
                    },
                    responses: { 200: { description: 'Tạo thành công' } },
                },
            },

            // ════════════════════════════════════════════════════════
            //  CATEGORIES
            // ════════════════════════════════════════════════════════
            '/api/v1/categories': {
                get: {
                    tags: ['Categories'],
                    summary: 'Lấy danh sách danh mục',
                    security: [],
                    responses: { 200: { description: 'Danh sách categories' } },
                },
                post: {
                    tags: ['Categories'],
                    summary: 'Tạo danh mục mới',
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: { name: { type: 'string', example: 'Điện thoại' } },
                                },
                            },
                        },
                    },
                    responses: { 200: { description: 'Tạo thành công' } },
                },
            },

            // ════════════════════════════════════════════════════════
            //  CART
            // ════════════════════════════════════════════════════════
            '/api/v1/carts': {
                get: {
                    tags: ['Cart'],
                    summary: 'Lấy giỏ hàng của user hiện tại',
                    security: [{ bearerAuth: [] }],
                    responses: { 200: { description: 'Thông tin giỏ hàng' } },
                },
            },
            '/api/v1/carts/{productId}': {
                post: {
                    tags: ['Cart'],
                    summary: 'Thêm sản phẩm vào giỏ hàng',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }],
                    requestBody: {
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: { quantity: { type: 'number', example: 1 } },
                                },
                            },
                        },
                    },
                    responses: { 200: { description: 'Thêm vào giỏ thành công' } },
                },
                delete: {
                    tags: ['Cart'],
                    summary: 'Xoá sản phẩm khỏi giỏ hàng',
                    security: [{ bearerAuth: [] }],
                    parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string' } }],
                    responses: { 200: { description: 'Xoá khỏi giỏ thành công' } },
                },
            },

            // ════════════════════════════════════════════════════════
            //  UPLOAD
            // ════════════════════════════════════════════════════════
            '/api/v1/upload/one_file': {
                post: {
                    tags: ['Upload'],
                    summary: 'Upload 1 file ảnh',
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        content: {
                            'multipart/form-data': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        file: { type: 'string', format: 'binary' },
                                    },
                                },
                            },
                        },
                    },
                    responses: {
                        200: { description: 'Upload thành công, trả về filename và path' },
                        404: { description: 'Không có file' },
                    },
                },
            },

            // ════════════════════════════════════════════════════════
            //  ROLES
            // ════════════════════════════════════════════════════════
            '/api/v1/roles': {
                get: {
                    tags: ['Roles'],
                    summary: 'Lấy danh sách roles',
                    security: [{ bearerAuth: [] }],
                    responses: { 200: { description: 'Danh sách roles' } },
                },
                post: {
                    tags: ['Roles'],
                    summary: 'Tạo role mới',
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: { name: { type: 'string', example: 'admin' } },
                                },
                            },
                        },
                    },
                    responses: { 200: { description: 'Tạo thành công' } },
                },
            },
        },
    },
    apis: [],
};

const swaggerSpec = swaggerJsdoc(options);
module.exports = swaggerSpec;
