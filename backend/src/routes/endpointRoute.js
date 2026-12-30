import { createEndpoint, getEndpoints , getEndpointById,updateEndpoint, toggleEndpoint, deleteEndpoint } from "../controllers/endpointController.js"; 
import { authenticateApiKey } from '../middleware/authMiddleware.js';
import express from 'express';

const endpointRouter=express.Router();

// Apply API key authentication middleware to all endpoint routes
endpointRouter.use(authenticateApiKey);

// create new endpoint 
endpointRouter.post('/', createEndpoint);
// get all the endpoints
endpointRouter.get('/', getEndpoints);
//get endpoint by id 
endpointRouter.get('/:id', getEndpointById);
// update endpoint 
endpointRouter.patch('/:id',updateEndpoint);
//toggle endpoint
endpointRouter.patch('/:id/status', toggleEndpoint);
//delete endpoint
endpointRouter.delete('/:id' , deleteEndpoint);


 export default endpointRouter;