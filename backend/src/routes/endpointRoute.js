import { 
  createEndpoint, 
  getEndpoints, 
  getEndpointById, 
  updateEndpoint, 
  toggleEndpoint, 
  deleteEndpoint, 
  getEndpointHistory, 
  getEndpointIncidents 
} from "../controllers/endpointController.js"; 
import { verifyToken } from '../middleware/authMiddleware.js';
import express from 'express';

const endpointRouter = express.Router();

// Apply JWT token verification middleware to all endpoint routes
endpointRouter.use(verifyToken);

endpointRouter.post('/', createEndpoint);
endpointRouter.get('/', getEndpoints);
endpointRouter.get('/:id', getEndpointById);
endpointRouter.patch('/:id', updateEndpoint);
endpointRouter.patch('/:id/status', toggleEndpoint);
endpointRouter.delete('/:id', deleteEndpoint);
endpointRouter.get('/:id/history', getEndpointHistory);
endpointRouter.get('/:id/incidents', getEndpointIncidents);

export default endpointRouter;
