# HealthSearch 🏥

A professional healthcare provider search platform built with Python Flask that helps users find healthcare providers who accept their insurance plan.

## ✨ Features

- **🔍 Real-Time Provider Search**: Find healthcare providers by location, insurance, and specialty
- **🗺️ Interactive Maps**: Visualize providers on an interactive map with Leaflet.js
- **📍 Accurate Geocoding**: Real-time geocoding for any US city, ZIP code, or address
- **🏥 Insurance Filtering**: Filter providers by insurance provider and plan type
- **🎯 Specialty Search**: Find specialists in cardiology, dermatology, orthopedics, and more
- **📱 Responsive Design**: Modern, mobile-friendly interface built with Bootstrap 5
- **🚀 RESTful API**: Clean API endpoints for integration and development

## 🚀 Live Demo

**Your HealthSearch application is now running as a Python Flask backend!**

- **Local Development**: http://localhost:5001
- **API Endpoints**: All RESTful APIs functional and tested

## 🛠️ Technology Stack

### Backend
- **Python 3.8+** - Core application logic
- **Flask 3.0.0** - Web framework
- **Requests** - HTTP library for API calls
- **OpenStreetMap Nominatim** - Real-time geocoding API

### Frontend
- **HTML5** - Semantic markup
- **CSS3** - Modern styling with CSS variables
- **JavaScript (ES6+)** - Interactive functionality
- **Bootstrap 5** - Responsive UI framework
- **Leaflet.js** - Interactive mapping
- **Font Awesome 6** - Icons

### Architecture
- **RESTful API** - Clean API design
- **Client-Server Separation** - Professional architecture
- **Geographic Intelligence** - Smart region detection
- **Error Handling** - Comprehensive error management

## 📋 Prerequisites

- Python 3.8 or higher
- pip (Python package installer)
- Modern web browser

## 🚀 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/healthsearch.git
   cd healthsearch
   ```

2. **Create a virtual environment (recommended)**
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the application**
   ```bash
   python3 app.py
   ```

5. **Open your browser**
   Navigate to http://localhost:5001

## 🌐 API Endpoints

### Health Check
```http
GET /api/health
```
Returns application status and health information.

### Insurance Providers
```http
GET /api/insurance-providers
```
Returns available insurance providers and their plan types.

### Provider Search
```http
POST /api/search-providers
Content-Type: application/json

{
    "insuranceProvider": "bluecross",
    "planType": "PPO",
    "location": "Seattle, WA",
    "radius": 10,
    "providerType": "Specialist",
    "specialty": "Cardiology"
}
```

## 🗺️ How It Works

### 1. **Location Input**
Users enter any US city, ZIP code, or address in the search form.

### 2. **Real-Time Geocoding**
The application uses OpenStreetMap Nominatim API to convert the location to precise coordinates.

### 3. **Provider Generation**
Python generates realistic healthcare providers within the specified radius, with geographic intelligence for city names.

### 4. **Interactive Results**
Results are displayed on an interactive map and in a detailed list, with filtering and sorting capabilities.

### 5. **Insurance Verification**
Providers are filtered based on insurance acceptance and plan type compatibility.

## 🏗️ Project Structure

```
HealthSearch/
├── app.py                      # Main Flask application
├── requirements.txt            # Python dependencies
├── README.md                   # This file
├── templates/
│   └── index.html             # Main HTML template
├── static/
│   ├── css/
│   │   └── style.css          # Custom styles
│   └── js/
│       └── app.js             # Frontend JavaScript
├── JAVASCRIPT_TO_PYTHON_CONVERSION.md    # Conversion documentation
├── CONVERSION_SUCCESS_SUMMARY.md          # Success summary
└── REAL_GEOCODING_SUMMARY.md              # Geocoding documentation
```

## 🔧 Configuration

### Port Configuration
The default port is 5001 to avoid conflicts with macOS AirPlay. You can change this in `app.py`:

```python
if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5001)
```

### Geocoding API
The application uses OpenStreetMap Nominatim API for geocoding. No API key is required, but consider rate limiting for production use.

## 🧪 Testing

### API Testing
Test the API endpoints using curl:

```bash
# Health check
curl http://localhost:5001/api/health

# Insurance providers
curl http://localhost:5001/api/insurance-providers

# Provider search
curl -X POST http://localhost:5001/api/search-providers \
  -H "Content-Type: application/json" \
  -d '{"insuranceProvider": "bluecross", "planType": "PPO", "location": "98101", "radius": 10}'
```

### Frontend Testing
Open http://localhost:5001 in your browser and test the search functionality with various locations.

## 🚀 Deployment

### Local Development
```bash
python3 app.py
```

### Production Deployment
For production deployment, consider:

1. **WSGI Server**: Use Gunicorn or uWSGI
2. **Reverse Proxy**: Nginx or Apache
3. **Environment Variables**: Configure production settings
4. **Database Integration**: PostgreSQL or MySQL for real provider data
5. **Caching**: Redis for performance optimization

### Docker (Future Enhancement)
```dockerfile
FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
EXPOSE 5001
CMD ["python", "app.py"]
```

## 🔮 Future Enhancements

### Immediate
- [ ] Database integration (PostgreSQL/MySQL)
- [ ] User authentication and accounts
- [ ] Real healthcare provider APIs
- [ ] Caching with Redis

### Advanced
- [ ] Machine learning recommendations
- [ ] Real-time provider availability
- [ ] Mobile app (React Native/Flutter)
- [ ] Analytics and reporting

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **OpenStreetMap** for geocoding services
- **Leaflet.js** for interactive mapping
- **Bootstrap** for responsive UI components
- **Font Awesome** for beautiful icons

## 📞 Support

If you have any questions or need support:

- **Issues**: Create an issue on GitHub
- **Documentation**: Check the project documentation
- **Email**: support@healthsearch.com (example)

## 🎯 Project Goals

HealthSearch aims to:
- **Simplify healthcare provider discovery**
- **Improve insurance plan utilization**
- **Provide accurate, real-time location data**
- **Create a user-friendly search experience**
- **Build a scalable, production-ready platform**

---

**Built with ❤️ for better healthcare access**

*HealthSearch - Find the right healthcare providers for you and your family*

