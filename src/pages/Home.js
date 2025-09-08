import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Form, InputGroup } from 'react-bootstrap';
import { foodAPI, cartAPI } from '../services/api';

const Home = () => {
    const [foodItems, setFoodItems] = useState([]);
    const [filteredItems, setFilteredItems] = useState([]);
    const [categories] = useState(['grocery', 'beverages', 'nonveg', 'veg', 'dairy', 'bakery', 'frozen']);
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        fetchFoodItems();
    }, []);

    useEffect(() => {
        filterItems();
    }, [foodItems, selectedCategory, searchQuery]);

    const fetchFoodItems = async () => {
        try {
            const response = await foodAPI.getAll();
            setFoodItems(response.data);
        } catch (error) {
            console.error('Error fetching food items:', error);
        }
    };

    const filterItems = () => {
        let filtered = [...foodItems];

        if (selectedCategory !== 'all') {
            filtered = filtered.filter(item => item.category === selectedCategory);
        }

        if (searchQuery) {
            filtered = filtered.filter(item =>
                item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                item.description.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        setFilteredItems(filtered);
    };

    const addToCart = async (foodItem) => {
        try {
            await cartAPI.addItem({
                food_item_id: foodItem.id,
                quantity: 1
            });
            alert('Item added to cart!');
        } catch (error) {
            console.error('Error adding to cart:', error);
            alert('Please login to add items to cart');
        }
    };

    return (
        <Container>
            <Row className="mb-4">
                <Col md={6}>
                    <h1>Delicias Food</h1>
                </Col>
                <Col md={6}>
                    <InputGroup>
                        <Form.Control
                            type="text"
                            placeholder="Search food items..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </InputGroup>
                </Col>
            </Row>

            <Row className="mb-4">
                <Col>
                    <div className="d-flex flex-wrap gap-2">
                        <Button
                            variant={selectedCategory === 'all' ? 'primary' : 'outline-primary'}
                            onClick={() => setSelectedCategory('all')}
                        >
                            All
                        </Button>
                        {categories.map(category => (
                            <Button
                                key={category}
                                variant={selectedCategory === category ? 'primary' : 'outline-primary'}
                                onClick={() => setSelectedCategory(category)}
                            >
                                {category.charAt(0).toUpperCase() + category.slice(1)}
                            </Button>
                        ))}
                    </div>
                </Col>
            </Row>

            <Row>
                {filteredItems.map(item => (
                    <Col key={item.id} md={4} className="mb-4">
                        <Card className="h-100">
                            <Card.Img
                                variant="top"
                                src={item.image_url}
                                style={{ height: '200px', objectFit: 'cover' }}
                            />
                            <Card.Body className="d-flex flex-column">
                                <Card.Title>{item.name}</Card.Title>
                                <Card.Text>{item.description}</Card.Text>
                                <Card.Text className="fw-bold">${item.price}</Card.Text>
                                <Card.Text className="text-muted">
                                    Category: {item.category}
                                </Card.Text>
                                <div className="mt-auto">
                                    <Button
                                        variant="primary"
                                        onClick={() => addToCart(item)}
                                    >
                                        Add to Cart
                                    </Button>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                ))}
            </Row>
        </Container>
    );
};

export default Home;