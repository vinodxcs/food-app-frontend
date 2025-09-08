import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Alert } from 'react-bootstrap';
import { cartAPI } from '../services/api';

const Cart = () => {
    const [cartItems, setCartItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchCartItems();
    }, []);

    const fetchCartItems = async () => {
        try {
            const response = await cartAPI.get();
            setCartItems(response.data.cart_items || []);
        } catch (error) {
            setError('Failed to load cart items');
            console.error('Error fetching cart:', error);
        }
    };

    const updateQuantity = async (itemId, newQuantity) => {
        if (newQuantity < 1) return;

        try {
            await cartAPI.updateItem(itemId, newQuantity);
            fetchCartItems(); // Refresh cart
        } catch (error) {
            setError('Failed to update quantity');
        }
    };

    const removeItem = async (itemId) => {
        try {
            await cartAPI.removeItem(itemId);
            fetchCartItems(); // Refresh cart
        } catch (error) {
            setError('Failed to remove item');
        }
    };

    const calculateTotal = () => {
        return cartItems.reduce((total, item) => {
            return total + (item.food_items.price * item.quantity);
        }, 0);
    };

    if (error) {
        return (
            <Container>
                <Alert variant="danger">{error}</Alert>
            </Container>
        );
    }

    return (
        <Container>
            <Row className="mb-4">
                <Col>
                    <h1>Shopping Cart</h1>
                </Col>
            </Row>

            {cartItems.length === 0 ? (
                <Alert variant="info">Your cart is empty</Alert>
            ) : (
                <>
                    <Table responsive>
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Price</th>
                                <th>Quantity</th>
                                <th>Total</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {cartItems.map(item => (
                                <tr key={item.id}>
                                    <td>
                                        <div className="d-flex align-items-center">
                                            <img
                                                src={item.food_items.image_url}
                                                alt={item.food_items.name}
                                                style={{ width: '50px', height: '50px', objectFit: 'cover', marginRight: '10px' }}
                                            />
                                            {item.food_items.name}
                                        </div>
                                    </td>
                                    <td>${item.food_items.price}</td>
                                    <td>
                                        <div className="d-flex align-items-center">
                                            <Button
                                                size="sm"
                                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                            >
                                                -
                                            </Button>
                                            <span className="mx-2">{item.quantity}</span>
                                            <Button
                                                size="sm"
                                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                            >
                                                +
                                            </Button>
                                        </div>
                                    </td>
                                    <td>${(item.food_items.price * item.quantity).toFixed(2)}</td>
                                    <td>
                                        <Button
                                            variant="danger"
                                            size="sm"
                                            onClick={() => removeItem(item.id)}
                                        >
                                            Remove
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>

                    <Row>
                        <Col md={{ span: 4, offset: 8 }}>
                            <Card>
                                <Card.Body>
                                    <h4>Cart Total: ${calculateTotal().toFixed(2)}</h4>
                                    <Button variant="primary" className="w-100 mt-3">
                                        Proceed to Checkout
                                    </Button>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </>
            )}
        </Container>
    );
};

export default Cart;