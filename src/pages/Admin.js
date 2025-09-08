import React, { useState, useEffect, useRef } from 'react';
import { Container, Row, Col, Card, Button, Form, Modal, Alert, Spinner } from 'react-bootstrap';
import { foodAPI } from '../services/api';
import { supabase } from '../services/supabase';

const Admin = () => {
    const [foodItems, setFoodItems] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [categories] = useState(['grocery', 'beverages', 'nonveg', 'veg', 'dairy', 'bakery', 'frozen']);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        category: 'grocery',
        image: null
    });
    const [imagePreview, setImagePreview] = useState(null);
    const [user, setUser] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);
    const [fetchLoading, setFetchLoading] = useState(true);

    const fileInputRef = useRef(null);

    useEffect(() => {
        checkUser();
        fetchFoodItems();
    }, []);

    const checkUser = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            setUser(user);

            if (!user) {
                setError('Please login to access admin panel');
                return;
            }

            const { data: profile, error: profileError } = await supabase
                .from('user_profiles')
                .select('*')
                .eq('id', user.id)
                .single();

            if (profileError) {
                console.error('Profile error:', profileError);
                setError('Error checking user privileges');
                return;
            }

            if (profile?.role !== 'admin') {
                setError('Access denied. Admin privileges required.');
            }
        } catch (error) {
            console.error('Error checking user:', error);
            setError('Error verifying user authentication');
        }
    };

    const fetchFoodItems = async () => {
        try {
            setFetchLoading(true);
            const response = await foodAPI.getAll();
            setFoodItems(response.data);
        } catch (error) {
            console.error('Error fetching food items:', error);
            setError('Failed to load food items. Please try again.');
        } finally {
            setFetchLoading(false);
        }
    };

    const validateForm = () => {
        if (!formData.name.trim()) {
            setError('Name is required');
            return false;
        }
        if (!formData.description.trim()) {
            setError('Description is required');
            return false;
        }
        if (!formData.price || parseFloat(formData.price) <= 0) {
            setError('Valid price is required');
            return false;
        }
        if (!editingItem && !formData.image) {
            setError('Image is required for new items');
            return false;
        }
        return true;
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            // Validate file type
            const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
            if (!validTypes.includes(file.type)) {
                setError('Please select a valid image file (JPEG, PNG, GIF, or WEBP)');
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
                return;
            }

            // Validate file size (5MB)
            if (file.size > 5 * 1024 * 1024) {
                setError('File size should not exceed 5MB');
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
                return;
            }

            setFormData({ ...formData, image: file });
            setError(''); // Clear any previous errors

            // Create image preview
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!validateForm()) {
            return;
        }

        setLoading(true);

        try {
            const formDataToSend = new FormData();
            formDataToSend.append('name', formData.name.trim());
            formDataToSend.append('description', formData.description.trim());
            formDataToSend.append('price', parseFloat(formData.price).toFixed(2));
            formDataToSend.append('category', formData.category);

            if (formData.image) {
                formDataToSend.append('image', formData.image);
            }

            if (editingItem) {
                await foodAPI.update(editingItem.id, formDataToSend);
                setSuccess('Item updated successfully!');
            } else {
                await foodAPI.create(formDataToSend);
                setSuccess('Item created successfully!');
            }

            setShowModal(false);
            resetForm();
            fetchFoodItems();

            // Auto-clear success message after 3 seconds
            setTimeout(() => setSuccess(''), 3000);
        } catch (error) {
            console.error('Submission error:', error);

            // Enhanced error handling
            if (error.response) {
                // Server responded with error status
                if (error.response.status === 401) {
                    setError('Authentication failed. Please log in again.');
                } else if (error.response.status === 403) {
                    setError('You do not have permission to perform this action.');
                } else if (error.response.data && error.response.data.error) {
                    setError(error.response.data.error);
                } else {
                    setError('Server error. Please try again later.');
                }
            } else if (error.request) {
                // Request was made but no response received
                setError('Network error. Please check your connection.');
            } else {
                // Other errors
                setError('An unexpected error occurred. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            name: '',
            description: '',
            price: '',
            category: 'grocery',
            image: null
        });
        setImagePreview(null);
        setEditingItem(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        setError('');
    };

    const handleEdit = (item) => {
        setEditingItem(item);
        setFormData({
            name: item.name,
            description: item.description,
            price: item.price,
            category: item.category,
            image: null
        });
        setImagePreview(item.image_url);
        setShowModal(true);
        setError('');
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this item? This action cannot be undone.')) {
            try {
                await foodAPI.delete(id);
                setSuccess('Item deleted successfully!');
                fetchFoodItems();

                // Auto-clear success message after 3 seconds
                setTimeout(() => setSuccess(''), 3000);
            } catch (error) {
                console.error('Delete error:', error);
                if (error.response?.data?.error) {
                    setError(error.response.data.error);
                } else {
                    setError('Failed to delete item. Please try again.');
                }
            }
        }
    };

    if (error && (error.includes('Access denied') || error.includes('Please login'))) {
        return (
            <Container className="mt-5">
                <Alert variant="danger" className="text-center">
                    {error}
                </Alert>
            </Container>
        );
    }

    return (
        <Container className="py-4">
            <Row className="mb-4">
                <Col>
                    <h1 className="mb-3">Admin Panel</h1>
                    <Button
                        onClick={() => {
                            resetForm();
                            setShowModal(true);
                        }}
                        variant="primary"
                        className="me-2"
                    >
                        Add New Food Item
                    </Button>
                    <Button
                        onClick={fetchFoodItems}
                        variant="outline-secondary"
                        disabled={fetchLoading}
                    >
                        {fetchLoading ? 'Refreshing...' : 'Refresh List'}
                    </Button>
                </Col>
            </Row>

            {error && (
                <Alert variant="danger" dismissible onClose={() => setError('')}>
                    {error}
                </Alert>
            )}

            {success && (
                <Alert variant="success" dismissible onClose={() => setSuccess('')}>
                    {success}
                </Alert>
            )}

            {fetchLoading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" role="status" variant="primary" />
                    <p className="mt-2">Loading food items...</p>
                </div>
            ) : (
                <Row>
                    {foodItems.length === 0 ? (
                        <Col className="text-center py-5">
                            <p>No food items found.</p>
                        </Col>
                    ) : (
                        foodItems.map(item => (
                            <Col key={item.id} md={4} className="mb-4">
                                <Card className="h-100">
                                    <Card.Img
                                        variant="top"
                                        src={item.image_url}
                                        style={{ height: '200px', objectFit: 'cover' }}
                                        onError={(e) => {
                                            e.target.src = 'https://via.placeholder.com/200x200?text=Image+Not+Found';
                                        }}
                                    />
                                    <Card.Body className="d-flex flex-column">
                                        <Card.Title>{item.name}</Card.Title>
                                        <Card.Text className="flex-grow-1">{item.description}</Card.Text>
                                        <Card.Text className="fw-bold">${parseFloat(item.price).toFixed(2)}</Card.Text>
                                        <Card.Text>
                                            <span className="badge bg-secondary">{item.category}</span>
                                        </Card.Text>
                                        <div className="mt-auto">
                                            <Button
                                                variant="warning"
                                                className="me-2"
                                                onClick={() => handleEdit(item)}
                                            >
                                                Edit
                                            </Button>
                                            <Button
                                                variant="danger"
                                                onClick={() => handleDelete(item.id)}
                                            >
                                                Delete
                                            </Button>
                                        </div>
                                    </Card.Body>
                                </Card>
                            </Col>
                        ))
                    )}
                </Row>
            )}

            <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>{editingItem ? 'Edit Food Item' : 'Add New Food Item'}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Name *</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        required
                                        isInvalid={error && error.toLowerCase().includes('name')}
                                    />
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label>Description *</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        required
                                        isInvalid={error && error.toLowerCase().includes('description')}
                                    />
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label>Price *</Form.Label>
                                    <Form.Control
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        value={formData.price}
                                        onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                        required
                                        isInvalid={error && error.toLowerCase().includes('price')}
                                    />
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label>Category *</Form.Label>
                                    <Form.Select
                                        value={formData.category}
                                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                        required
                                    >
                                        {categories.map(category => (
                                            <option key={category} value={category}>
                                                {category.charAt(0).toUpperCase() + category.slice(1)}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label>Image {!editingItem && '*'}</Form.Label>
                                    <Form.Control
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/jpeg, image/png, image/gif, image/webp"
                                        onChange={handleImageChange}
                                        required={!editingItem}
                                        isInvalid={error && error.toLowerCase().includes('image')}
                                    />
                                    <Form.Text className="text-muted">
                                        Max file size: 5MB. Supported formats: JPEG, PNG, GIF, WEBP
                                    </Form.Text>
                                </Form.Group>
                            </Col>

                            <Col md={6}>
                                <div className="d-flex flex-column align-items-center">
                                    <h5>Image Preview</h5>
                                    {imagePreview ? (
                                        <img
                                            src={imagePreview}
                                            alt="Preview"
                                            style={{
                                                maxWidth: '100%',
                                                maxHeight: '300px',
                                                objectFit: 'contain',
                                                border: '1px solid #ddd',
                                                borderRadius: '5px',
                                                padding: '5px'
                                            }}
                                        />
                                    ) : (
                                        <div
                                            style={{
                                                width: '100%',
                                                height: '300px',
                                                border: '2px dashed #ddd',
                                                borderRadius: '5px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                color: '#999'
                                            }}
                                        >
                                            {editingItem ? 'Current image will be kept' : 'No image selected'}
                                        </div>
                                    )}
                                </div>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowModal(false)} disabled={loading}>
                            Cancel
                        </Button>
                        <Button variant="primary" type="submit" disabled={loading}>
                            {loading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Processing...
                                </>
                            ) : (
                                editingItem ? 'Update' : 'Create'
                            )}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </Container>
    );
};

export default Admin;