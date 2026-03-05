// Environment configuration for API endpoints
export const environment = {
  production: false,
  apiGatewayUrl: 'http://localhost:8085',
  courseServiceBasePath: '/api/courses',
  uploadBasePath: '/api/courses/uploads',  // ← Add /uploads
};