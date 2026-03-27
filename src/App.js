import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  ArrowLeft, 
  ArrowRight, 
  RotateCw, 
  Plus, 
  X, 
  Shield, 
  Globe, 
  ExternalLink,
  Settings,
  History
} from 'lucide-react';

// Configuration Constants
const BARE_MUX_WORKER = "https://t9oscuh.vercel.app/baremux/worker.js";
const WISP_URL = "wss://wisp.rhw.one/";
const UV_CONFIG_PATH = "/uv/uv.config.js";
const UV_BUNDLE_PATH = "/uv/uv.bundle.js";
const UV_SW_PATH = "/uv/uv.sw.js";

const App = () => {
  const [tabs, setTabs] = useState([
    { id: 1, title: 'New Tab', url: 'about:blank', active: true, loading: false }
  ]);
  const [urlInput, setUrlInput] = useState('');
  const [isProxyReady, setIsProxyReady] = useState(false);
  const [error, setError] = useState(null);
  
  const iframeRefs = useRef({});

  // Initialize Bare Mux and Service Worker
  useEffect(() => {
    const initProxy = async () => {
      try {
        // 1. Load UV Scripts (Assuming they are hosted relative to the app)
        // In a real environment, these scripts must be accessible.
        // We'll proceed with the Bare Mux setup you provided.
        
        if (window.BareMux) {
          const connection = new window.BareMux.BareMuxConnection(BARE_MUX_WORKER);
          await connection.setTransport("/libcurl/index.mjs", [{ websocket: WISP_URL }]);
          console.log("Proxy Transport set to Wisp:", WISP_URL);
        }

        // Register UV Service Worker
        if ('serviceWorker' in navigator) {
          await navigator.serviceWorker.register(UV_SW_PATH, {
            scope: '/service/'
          });
          setIsProxyReady(true);
        } else {
          throw new Error("Service Workers are not supported in this browser.");
        }
      } catch (err) {
        console.error("Proxy Init Error:", err);
        setError("Failed to initialize proxy backend. Ensure UV files are present.");
      }
    };

    // Load dependencies dynamically if not present
    const script = document.createElement('script');
    script.src = UV_BUNDLE_PATH;
    script.onload = () => {
      const configScript = document.createElement('script');
      configScript.src = UV_CONFIG_PATH;
      configScript.onload = initProxy;
      document.head.appendChild(configScript);
    };
    document.head.appendChild(script);

  }, []);

  const activeTab = tabs.find(t => t.active);

  const encodeUrl = (url) => {
    if (!url) return "";
    if (url.startsWith('http')) return window.__uv$config.prefix + window.__uv$config.encodeUrl(url);
    if (url.includes('.') && !url.includes(' ')) return window.__uv$config.prefix + window.__uv$config.encodeUrl('https://' + url);
    return window.__uv$config.prefix + window.__uv$config.encodeUrl('https://www.google.com/search?q=' + encodeURIComponent(url));
  };

  const navigate = (e) => {
    e.preventDefault();
    if (!urlInput) return;

    const proxyUrl = encodeUrl(urlInput);
    
    setTabs(prev => prev.map(t => 
      t.active ? { ...t, url: proxyUrl, title: urlInput } : t
    ));
  };

  const addTab = () => {
    const newId = Date.now();
    setTabs(prev => [
      ...prev.map(t => ({ ...t, active: false })),
      { id: newId, title: 'New Tab', url: 'about:blank', active: true, loading: false }
    ]);
    setUrlInput('');
  };

  const closeTab = (id, e) => {
    e.stopPropagation();
    if (tabs.length === 1) return;
    const newTabs = tabs.filter(t => t.id !== id);
    if (tabs.find(t => t.id === id).active) {
      newTabs[newTabs.length - 1].active = true;
    }
    setTabs(newTabs);
  };

  const switchTab = (id) => {
    setTabs(prev => prev.map(t => ({ ...t, active: t.id === id })));
    const tab = tabs.find(t => t.id === id);
    setUrlInput(tab.url === 'about:blank' ? '' : tab.title);
  };

  return (
    <div className="flex flex-col h-screen w-full bg-[#1e1e1e] text-gray-200 overflow-hidden font-sans">
      {/* Tab Bar */}
      <div className="flex items-center px-2 pt-2 bg-[#121212] gap-1 overflow-x-auto no-scrollbar">
        {tabs.map(tab => (
          <div 
            key={tab.id}
            onClick={() => switchTab(tab.id)}
            className={`flex items-center min-w-[140px] max-w-[200px] h-9 px-3 rounded-t-lg cursor-pointer transition-all duration-200 ${
              tab.active ? 'bg-[#1e1e1e] text-white' : 'bg-[#121212] hover:bg-[#2a2a2a] text-gray-400'
            }`}
          >
            <Globe size={14} className="mr-2 flex-shrink-0" />
            <span className="text-xs truncate flex-grow select-none">{tab.title}</span>
            <button 
              onClick={(e) => closeTab(tab.id, e)}
              className="ml-2 p-0.5 rounded-full hover:bg-gray-600 transition-colors"
            >
              <X size={12} />
            </button>
          </div>
        ))}
        <button 
          onClick={addTab}
          className="p-1.5 mb-1 ml-1 rounded-md hover:bg-[#2a2a2a] text-gray-400 transition-colors"
        >
          <Plus size={18} />
        </button>
      </div>

      {/* Control Bar */}
      <div className="flex items-center p-2 bg-[#1e1e1e] border-b border-[#333] gap-3">
        <div className="flex gap-1">
          <button className="p-2 hover:bg-[#333] rounded-full disabled:opacity-30">
            <ArrowLeft size={18} />
          </button>
          <button className="p-2 hover:bg-[#333] rounded-full disabled:opacity-30">
            <ArrowRight size={18} />
          </button>
          <button className="p-2 hover:bg-[#333] rounded-full">
            <RotateCw size={18} />
          </button>
        </div>

        <form onSubmit={navigate} className="flex-grow relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
            {isProxyReady ? <Shield size={16} className="text-green-500" /> : <Search size={16} />}
          </div>
          <input 
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Search or enter a URL"
            className="w-full bg-[#2a2a2a] border border-[#444] rounded-full py-1.5 pl-10 pr-4 text-sm focus:outline-none focus:border-blue-500 transition-colors"
          />
        </form>

        <div className="flex gap-1">
          <button className="p-2 hover:bg-[#333] rounded-full">
            <History size={18} />
          </button>
          <button className="p-2 hover:bg-[#333] rounded-full">
            <Settings size={18} />
          </button>
        </div>
      </div>

      {/* Browser Viewport */}
      <div className="flex-grow bg-white relative">
        {error && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#1e1e1e] p-6 text-center">
            <Shield size={48} className="text-red-500 mb-4" />
            <h2 className="text-xl font-bold mb-2">Proxy Connection Error</h2>
            <p className="text-gray-400 max-w-md mb-6">{error}</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition-colors"
            >
              Retry Initialization
            </button>
          </div>
        )}

        {!isProxyReady && !error && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#1e1e1e]">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-gray-400 animate-pulse">Establishing Secure Wisp Tunnel...</p>
          </div>
        )}

        {tabs.map(tab => (
          <div 
            key={tab.id}
            className={`absolute inset-0 w-full h-full bg-white transition-opacity duration-300 ${
              tab.active ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            {tab.url === 'about:blank' ? (
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#1e1e1e] text-white p-4">
                <div className="mb-8 p-4 bg-blue-600 rounded-2xl shadow-2xl shadow-blue-900/20">
                  <Globe size={64} />
                </div>
                <h1 className="text-4xl font-black mb-2 tracking-tight">Ultraviolet</h1>
                <p className="text-gray-400 mb-8 max-w-sm text-center">
                  Secure, proxied browsing powered by Wisp and Bare Mux.
                </p>
                <div className="w-full max-w-xl grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {['Google', 'YouTube', 'Discord', 'Reddit', 'GitHub', 'Twitter'].map(site => (
                    <button 
                      key={site}
                      onClick={() => {
                        const url = `https://${site.toLowerCase()}.com`;
                        setUrlInput(url);
                        setTabs(prev => prev.map(t => t.active ? { ...t, url: encodeUrl(url), title: site } : t));
                      }}
                      className="flex items-center justify-center gap-2 p-4 bg-[#2a2a2a] hover:bg-[#333] rounded-xl border border-[#444] transition-all group"
                    >
                      <ExternalLink size={14} className="text-blue-400 group-hover:scale-110 transition-transform" />
                      <span className="text-sm font-medium">{site}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <iframe 
                src={tab.url}
                className="w-full h-full border-none"
                title={`browser-tab-${tab.id}`}
                sandbox="allow-forms allow-modals allow-orientation-lock allow-pointer-lock allow-popups allow-popups-to-escape-sandbox allow-presentation allow-same-origin allow-scripts allow-storage-access-by-user-activation"
              />
            )}
          </div>
        ))}
      </div>

      {/* Footer Status */}
      <div className="px-3 py-1 bg-[#121212] border-t border-[#333] flex justify-between items-center text-[10px] text-gray-500 uppercase tracking-widest">
        <div className="flex items-center gap-2">
          <div className={`w-1.5 h-1.5 rounded-full ${isProxyReady ? 'bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]' : 'bg-yellow-500 animate-pulse'}`}></div>
          <span>{isProxyReady ? 'Proxy Active' : 'Connecting...'}</span>
        </div>
        <div>
          <span>WISP: {WISP_URL.split('://')[1]}</span>
        </div>
      </div>
    </div>
  );
};

export default App;
