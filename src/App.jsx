import React, { useEffect, useState } from "react";
import axios from "axios";


const API_KEY = import.meta.env.VITE_UNSPLASH_API_KEY;

function App() {
  const [data, setData] = useState([]);
  const [index, setIndex] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [searchQuery, setSearchQuery] = useState("technology");
  const [searchInput, setSearchInput] = useState("");
  const [currentView, setCurrentView] = useState("home"); 
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  const [savedImages, setSavedImages] = useState(() => {
    const saved = localStorage.getItem("savedGalleryImages");
    return saved ? JSON.parse(saved) : [];
  });

  // Sync to localStorage with a safety net for 5MB Quota Limits
  useEffect(() => {
    try {
      localStorage.setItem("savedGalleryImages", JSON.stringify(savedImages));
    } catch (e) {
      alert("Storage limit reached! Local storage can only hold about 5MB. Please delete some saved/uploaded images to add more.");
    }
  }, [savedImages]);

  async function getData() {
    setIsLoading(true);
    setError(null);
    try {
      const response = await axios.get(
        `https://api.unsplash.com/search/photos?page=${index}&query=${searchQuery}&per_page=24&client_id=${API_KEY}`
      );
      setData(response.data.results);
    } catch (err) {
      setError("Failed to fetch images. Check your API key or rate limit.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (API_KEY !== "YOUR_ACCESS_KEY_HERE") {
      getData();
    } else {
      setError("Please add your Unsplash Access Key to the code.");
      setIsLoading(false);
    }
  }, [index, searchQuery]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setSelectedImage(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setSearchQuery(searchInput);
      setIndex(1);
      setCurrentView("home"); 
    }
  };

  const handleDelete = (id, e) => {
    e.stopPropagation(); 
    if (currentView === "home") {
      setData((prev) => prev.filter((img) => img.id !== id));
    } else if (currentView === "user") {
      setSavedImages((prev) => prev.filter((img) => img.id !== id));
    }
  };

  const handleSave = (image, e) => {
    e.stopPropagation();
    const isAlreadySaved = savedImages.some((img) => img.id === image.id);
    if (!isAlreadySaved) {
      setSavedImages((prev) => [image, ...prev]);
    }
  };

  // Feature: Upload Image from Desktop
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result;
      
      // We mock the Unsplash data structure so our ImageCard can read it
      const newImage = {
        id: `local-${Date.now()}`,
        urls: {
          regular: base64String,
          full: base64String,
        },
        user: {
          name: "Local User (You)",
          location: "Uploaded from Desktop",
        },
        created_at: new Date().toISOString(),
        alt_description: file.name,
      };
      
      setSavedImages((prev) => [newImage, ...prev]);
      setCurrentView("user"); // Instantly switch to User view to see the upload
    };
    
    reader.readAsDataURL(file);
    e.target.value = null; // Reset input so you can upload the same file again if deleted
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Not available";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const ImageCard = ({ elem }) => {
    const isSaved = savedImages.some((img) => img.id === elem.id);
    const isLocal = elem.id.toString().startsWith('local-');
    
    return (
      <div className="bg-gray-800 rounded-xl overflow-hidden shadow-lg flex flex-col transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
        <div 
          className="group relative aspect-square cursor-pointer overflow-hidden bg-gray-900"
          onClick={() => setSelectedImage(elem)}
        >
          <img
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
            src={elem.urls.regular}
            alt={elem.alt_description || `By ${elem.user.name}`}
            loading="lazy"
          />
          
          <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            {currentView !== "user" && !isLocal && (
               <button 
                onClick={(e) => handleSave(elem, e)}
                className={`p-2 rounded-full backdrop-blur-sm transition-colors ${isSaved ? 'bg-amber-500 text-gray-900' : 'bg-black/50 text-white hover:bg-amber-500 hover:text-gray-900'}`}
                title="Save Image"
               >
                 <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
               </button>
            )}
            
            <button 
              onClick={(e) => handleDelete(elem.id, e)}
              className="p-2 rounded-full bg-black/50 text-white hover:bg-red-500 backdrop-blur-sm transition-colors"
              title="Remove from view"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </div>

        <div className="p-4 flex flex-col gap-1 border-t border-gray-700 bg-gray-800 z-10">
          <h3 className="font-semibold text-white truncate text-lg">
            {elem.user.name}
          </h3>
          <p className="text-sm text-gray-400 truncate">
            <span className="font-medium text-gray-300">Place:</span> {elem.user?.location || "Not available"}
          </p>
          <p className="text-sm text-gray-400 truncate">
            <span className="font-medium text-gray-300">Date:</span> {formatDate(elem.created_at)}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6 md:p-10 font-sans">
      
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center mb-10 gap-6 relative">
        <h1 
          className="text-4xl font-bold tracking-tight cursor-pointer shrink-0"
          onClick={() => setCurrentView("home")}
        >
          Photo<span className="text-amber-500">Gallery</span>
        </h1>
        
        {currentView === "home" && (
          <>
            <form onSubmit={handleSearch} className="flex w-full md:w-auto gap-2">
              <input
                type="text"
                placeholder="Search images..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full md:w-64 px-4 py-2 rounded-lg bg-gray-800 text-white border border-gray-700 focus:outline-none focus:border-amber-500 transition-colors"
              />
              <button 
                type="submit"
                className="bg-amber-500 hover:bg-amber-600 text-gray-900 font-bold px-6 py-2 rounded-lg transition-colors"
              >
                Search
              </button>
            </form>

            <div className="flex items-center gap-4 bg-gray-800 p-2 rounded-lg shadow-lg shrink-0">
              <button
                disabled={index <= 1 || isLoading}
                onClick={() => setIndex((prev) => Math.max(1, prev - 1))}
                className="disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-700 transition-colors p-2 rounded text-amber-400 font-bold"
              >
                &larr; Prev
              </button>
              <span className="font-semibold text-lg min-w-20 text-center">
                Page {index}
              </span>
              <button
                disabled={isLoading}
                onClick={() => setIndex((prev) => prev + 1)}
                className="disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-700 transition-colors p-2 rounded text-amber-400 font-bold"
              >
                Next &rarr;
              </button>
            </div>
          </>
        )}

        <div className="flex items-center gap-3 shrink-0">
          {/* Upload Button */}
          <label htmlFor="image-upload" className="cursor-pointer flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-gray-900 px-4 py-2 rounded-lg transition-colors font-bold">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
            Upload
          </label>
          <input
            type="file"
            accept="image/*"
            id="image-upload"
            className="hidden"
            onChange={handleImageUpload}
          />

          {/* Menu Dropdown */}
          <div className="relative">
            <button 
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 border border-gray-600 px-4 py-2 rounded-lg transition-colors font-medium"
            >
              Menu
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </button>

            {isMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-2xl overflow-hidden z-20">
                <button 
                  onClick={() => { setCurrentView("home"); setIsMenuOpen(false); }}
                  className={`w-full text-left px-4 py-3 hover:bg-gray-700 transition-colors ${currentView === 'home' ? 'text-amber-500 font-bold' : 'text-white'}`}
                >
                  Home
                </button>
                <button 
                  onClick={() => { setCurrentView("user"); setIsMenuOpen(false); }}
                  className={`w-full text-left px-4 py-3 hover:bg-gray-700 transition-colors border-t border-gray-700 ${currentView === 'user' ? 'text-amber-500 font-bold' : 'text-white'}`}
                >
                  User (Saved)
                </button>
                <button 
                  onClick={() => { setCurrentView("about"); setIsMenuOpen(false); }}
                  className={`w-full text-left px-4 py-3 hover:bg-gray-700 transition-colors border-t border-gray-700 ${currentView === 'about' ? 'text-amber-500 font-bold' : 'text-white'}`}
                >
                  About
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        
        {currentView === "about" && (
          <div className="bg-gray-800 p-8 rounded-xl max-w-2xl mx-auto text-center shadow-lg border border-gray-700 mt-10">
            <h2 className="text-3xl font-bold mb-4 text-amber-500">About PhotoGallery</h2>
            <p className="text-gray-300 leading-relaxed text-lg">
              Welcome to PhotoGallery. This application allows users to explore high-quality imagery curated from professional photographers worldwide. 
              Search for specific topics, discover new aesthetics, securely save your favorite shots, or upload your own images directly to your local device.
            </p>
          </div>
        )}

        {currentView === "user" && (
          <div>
            <h2 className="text-2xl font-bold mb-6 border-b border-gray-700 pb-2">Your Collection</h2>
            {savedImages.length === 0 ? (
              <div className="text-center text-gray-400 py-20 bg-gray-800 rounded-xl border border-gray-700">
                You haven't saved or uploaded any photos yet. Click "Upload" or save an image from Home!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {savedImages.map((elem) => (
                  <ImageCard key={elem.id} elem={elem} />
                ))}
              </div>
            )}
          </div>
        )}

        {currentView === "home" && (
          <>
            {error && (
              <div className="bg-red-500/20 text-red-400 p-4 rounded-lg text-center border border-red-500/50 mb-8">
                {error}
              </div>
            )}

            {!error && (
              <h2 className="text-xl text-gray-400 mb-6 capitalize">
                Showing results for: <span className="text-white font-semibold">{searchQuery}</span>
              </h2>
            )}

            {isLoading && !error && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {[...Array(24)].map((_, i) => (
                  <div key={i} className="aspect-4/5 bg-gray-800 animate-pulse rounded-xl shadow-sm"></div>
                ))}
              </div>
            )}

            {!isLoading && !error && data.length === 0 && (
              <div className="text-center text-gray-400 py-20">
                No images found. Try a different search term!
              </div>
            )}

            {!isLoading && !error && data.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {data.map((elem) => (
                  <ImageCard key={elem.id} elem={elem} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {selectedImage && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={() => setSelectedImage(null)}
        >
          <button 
            className="absolute top-6 right-6 text-white/70 hover:text-white text-4xl p-2 transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedImage(null);
            }}
          >
            &times;
          </button>
          
          <div className="relative max-w-5xl w-full max-h-[90vh] flex flex-col items-center">
            <img
              src={selectedImage.urls.full}
              alt={selectedImage.alt_description || `By ${selectedImage.user.name}`}
              className="max-w-full max-h-[85vh] object-contain rounded-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()} 
            />
            <div className="absolute -bottom-10 text-center w-full">
              <p className="text-lg font-medium text-gray-300">
                Photo by <span className="text-white font-bold">{selectedImage.user.name}</span>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;