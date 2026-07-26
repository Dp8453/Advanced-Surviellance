import { Express } from 'express';
import swaggerUi from 'swagger-ui-express';

export const openApiSpec = {
  openapi: '3.0.0',
  info: {
    title: 'AI Surveillance System SOC API',
    version: '1.0.0',
    description: 'Production-grade RESTful API documentation for AI Surveillance platform with Gemini Vision AI, FFmpeg keyframe ingestion, and tactical suspect geolocation tracking.',
    contact: {
      name: 'SOC Engineering Team',
    },
  },
  servers: [
    {
      url: 'http://localhost:5000',
      description: 'Local Development Server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Provide Bearer Access Token generated via /api/auth/login or /api/auth/signup',
      },
    },
    schemas: {
      ApiResponseEnvelope: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Operation completed successfully' },
          data: { type: 'object' },
          meta: { type: 'object' },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Invalid input data or authorization error' },
          status: { type: 'string', example: 'fail' },
          stack: { type: 'string', example: 'Error: ... (only in development)' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '6793e2b10a9c8b0012345678' },
          name: { type: 'string', example: 'Operator One' },
          email: { type: 'string', example: 'operator@aisurveillance.com' },
          role: { type: 'string', enum: ['admin', 'operator'], example: 'operator' },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: {
          token: { type: 'string', description: 'Access token alias' },
          accessToken: { type: 'string', description: 'Short-lived JWT Access Token (15m)' },
          refreshToken: { type: 'string', description: 'Long-lived JWT Refresh Token (7d)' },
          user: { $ref: '#/components/schemas/User' },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'System Health Check',
        tags: ['System'],
        responses: {
          '200': {
            description: 'System is operational',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'nominal' },
                    timestamp: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/auth/signup': {
      post: {
        summary: 'Register New Operator',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'John Operator' },
                  email: { type: 'string', example: 'john@aisurveillance.com' },
                  password: { type: 'string', example: 'secret123' },
                  role: { type: 'string', enum: ['admin', 'operator'], example: 'operator' },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Operator account created successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Operator registered successfully' },
                    data: { $ref: '#/components/schemas/AuthResponse' },
                  },
                },
              },
            },
          },
          '400': { description: 'Validation failure', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/auth/login': {
      post: {
        summary: 'Authenticate Operator',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'admin@aisurviellance.com' },
                  password: { type: 'string', example: 'password123' },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Authentication successful',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Authentication successful' },
                    data: { $ref: '#/components/schemas/AuthResponse' },
                  },
                },
              },
            },
          },
          '401': { description: 'Invalid credentials', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
  },
};

export function setupSwagger(app: Express): void {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
}
