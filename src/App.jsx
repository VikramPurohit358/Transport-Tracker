import React, { useState, useEffect } from "react";

const FALLBACK_TODOS = [
  { id: 1, title: "Morning office commute" },
  { id: 2, title: "City center loop" },
  { id: 3, title: "Airport express" },
  { id: 4, title: "Old town circular" },
  { id: 5, title: "Business district shuttle" },
  { id: 6, title: "University connector" },
];

function formatTime(date) {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

function minutesUntil(from, to) {
  const diffMs = to.getTime() - from.getTime();
  const diffMin = Math.round(diffMs / 60000);
  if (diffMin <= 0) {
    return "now";
  }
  if (diffMin === 1) {
    return "in 1 minute";
  }
  return `in ${diffMin} minutes`;
}

function App() {
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  function mapItemsToRoutes(todos) {
    const now = new Date();

    return todos.slice(0, 12).map((todo, index) => {
      const nextArrival = new Date(now.getTime() + (index + 1) * 5 * 60000);
      const secondArrival = new Date(nextArrival.getTime() + 10 * 60000);
      const thirdArrival = new Date(secondArrival.getTime() + 10 * 60000);

      const rawTitle = (todo.title || "Route").trim();
      const label =
        rawTitle.length === 0
          ? "Route"
          : rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);

      return {
        id: todo.id,
        routeNumber: `R-${String(todo.id).padStart(3, "0")}`,
        name: label.slice(0, 40),
        nextArrival,
        upcomingArrivals: [nextArrival, secondArrival, thirdArrival],
      };
    });
  }

  async function fetchRoutes() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("https://jsonplaceholder.typicode.com/todos");
      if (!response.ok) {
        throw new Error("Network error while fetching routes.");
      }

      const data = await response.json();
      const todos = Array.isArray(data) ? data : [];
      const mapped = mapItemsToRoutes(todos);

      setRoutes(mapped);
      if (!selectedRouteId && mapped.length > 0) {
        setSelectedRouteId(String(mapped[0].id));
      }
      setLastUpdated(new Date());
    } catch (err) {
      const mapped = mapItemsToRoutes(FALLBACK_TODOS);

      setRoutes(mapped);
      if (!selectedRouteId && mapped.length > 0) {
        setSelectedRouteId(String(mapped[0].id));
      }
      setLastUpdated(new Date());
      setError(
        "Live data could not be loaded from JSONPlaceholder. Showing sample routes instead.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    fetchRoutes();
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => {
      fetchRoutes();
    }, 30000);

    return () => clearInterval(intervalId);
  }, []);

  const now = new Date();
  const selectedRoute =
    routes.find((r) => String(r.id) === String(selectedRouteId)) || null;

  const nextArrivingRoute =
    routes.length > 0
      ? routes.slice().sort((a, b) => a.nextArrival - b.nextArrival)[0]
      : null;

  return (
    <div className="app">
      <div className="app-header">
        <div>
          <h1 className="title">Public Transport Tracker</h1>
          <p className="subtitle">
            Simulated arrivals powered by the JSONPlaceholder todos API.
          </p>
        </div>
        <span className="pill">Live Feed</span>
      </div>

      <div className="controls">
        <div>
          <label htmlFor="route-select">Select route</label>
          <select
            id="route-select"
            value={selectedRouteId}
            onChange={(e) => setSelectedRouteId(e.target.value)}
          >
            {routes.length === 0 && <option value="">Loading routes...</option>}
            {routes.map((route) => (
              <option key={route.id} value={route.id}>
                {route.routeNumber} – {route.name}
              </option>
            ))}
          </select>
        </div>

        <button
          className="button"
          onClick={fetchRoutes}
          disabled={isLoading}
          type="button"
        >
          🔄 Refresh now
        </button>
      </div>

      {lastUpdated && (
        <div className="timestamp">
          <strong>Last updated:</strong> {formatTime(lastUpdated)} (auto-refresh
          every 30s)
        </div>
      )}

      {error && <div className="error">{error}</div>}

      <div className="routes-layout">
        <div className="panel">
          <div className="panel-title">All routes (next arrivals)</div>
          {routes.length === 0 ? (
            <div className="empty">
              {isLoading ? "Loading routes..." : "No routes loaded yet."}
            </div>
          ) : (
            <ul className="route-list">
              {routes.map((route) => {
                const isNext =
                  nextArrivingRoute && route.id === nextArrivingRoute.id;
                const isSelected =
                  selectedRoute && route.id === selectedRoute.id;

                return (
                  <li key={route.id} className="route-item">
                    <div className="route-main">
                      <span className="route-name">
                        {route.routeNumber} &middot; {route.name}
                      </span>
                      <span className="route-meta">
                        Arrives at {formatTime(route.nextArrival)} (
                        {minutesUntil(now, route.nextArrival)})
                      </span>
                    </div>
                    <div>
                      {isNext && <span className="badge badge-next">Next up</span>}
                      {isSelected && (
                        <span
                          className="badge badge-selected"
                          style={{ marginLeft: isNext ? 6 : 0 }}
                        >
                          Selected
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="panel">
          <div className="panel-title">Selected route details</div>
          {!selectedRoute ? (
            <div className="empty">Choose a route from the dropdown.</div>
          ) : (
            <div className="selected-details">
              <div>
                <strong>Route:</strong> {selectedRoute.routeNumber}
              </div>
              <div>
                <strong>Name:</strong> {selectedRoute.name}
              </div>
              <div className="selected-time">
                <strong>Upcoming times:</strong>
                <br />
                {selectedRoute.upcomingArrivals.map((time, index) => (
                  <div key={index}>
                    {formatTime(time)} ({minutesUntil(now, time)})
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;