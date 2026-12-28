import { createEndpoint, getEndpoints , getEndpointById,updateEndpoint, toggleEndpoint, deleteEndpoint } from "../controllers/endpointController.js"; 
import express from 'express';

const endpointRouter=express.Router();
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