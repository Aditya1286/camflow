import swaggerJsdoc from 'swagger-jsdoc';

export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'CampusFlow API',
      version: '1.0.0',
      description:
        'CampusFlow — Plan Faster. Build Together. Ship on Time. Student-first Hackathon & Capstone Project Management Platform.',
    },
    servers: [{ url: '/api/v1', description: 'API v1' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
    paths: {
      '/auth/register': {
        post: { summary: 'Register a new user', tags: ['Auth'] },
      },
      '/auth/login': {
        post: { summary: 'Login and obtain JWT + refresh cookie', tags: ['Auth'] },
      },
      '/auth/refresh': {
        post: { summary: 'Rotate refresh token', tags: ['Auth'] },
      },
      '/projects': {
        get: { summary: 'List user projects', tags: ['Projects'] },
        post: { summary: 'Create Hackathon or Capstone project', tags: ['Projects'] },
      },
      '/projects/{projectId}/tasks': {
        get: { summary: 'List project tasks', tags: ['Tasks'] },
        post: { summary: 'Create project task', tags: ['Tasks'] },
      },
      '/projects/{projectId}/risks': {
        get: { summary: 'Run Team Risk Radar analysis', tags: ['Risk Radar'] },
      },
      '/github/webhooks': {
        post: { summary: 'Receive HMAC-SHA256 verified GitHub webhooks', tags: ['GitHub'] },
      },
      '/analytics/dashboard': {
        get: { summary: 'Get personalized user dashboard analytics', tags: ['Analytics'] },
      },
    },
  },
  apis: [],
});
