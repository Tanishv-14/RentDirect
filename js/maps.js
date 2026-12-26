(() => {
  const MAP_CENTER = [28.4744, 77.4820];
  const DEFAULT_GREATER_NOIDA_COORDINATES = [28.4744, 77.4820];
  const WALKING_SPEED_KMH = 5;
  const listingsMaps = new WeakMap();

  function getCoordinates(location) {
    if (!location) return null;
    const rawLatitude = location.latitude ?? location.lat;
    const rawLongitude = location.longitude ?? location.lng ?? location.lon;
    if (rawLatitude === null || rawLatitude === undefined || rawLatitude === '' ||
        rawLongitude === null || rawLongitude === undefined || rawLongitude === '') return null;
    const latitude = Number(rawLatitude);
    const longitude = Number(rawLongitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return null;
    }
    return [latitude, longitude];
  }

  function getPropertyCoordinates(property) {
    const coordinates = getCoordinates(property);
    if (coordinates) return coordinates;

    const campusCoordinates = getCoordinates(getCollege(property?.collegeId)) || DEFAULT_GREATER_NOIDA_COORDINATES;
    const key = String(property?.id || property?.title || property?.address || '');
    let hash = 0;
    for (let index = 0; index < key.length; index += 1) {
      hash = (hash * 31 + key.charCodeAt(index)) | 0;
    }

    const angle = (Math.abs(hash) % 360) * Math.PI / 180;
    const radius = 0.002 + (Math.abs(hash >> 8) % 5) * 0.001;
    return [
      campusCoordinates[0] + Math.sin(angle) * radius,
      campusCoordinates[1] + Math.cos(angle) * radius
    ];
  }

  function getCollege(collegeId) {
    return (window.RENTDIRECT_CONFIG?.COLLEGES || []).find(college => college.id === collegeId) || null;
  }

  function getDistanceKm(property, collegeId) {
    if (property.collegeId === collegeId) {
      const sourceDistance = String(property.distanceToCollege || '').match(/([\d.]+)\s*(km|m)\b/i);
      if (sourceDistance) {
        const distance = Number(sourceDistance[1]);
        if (Number.isFinite(distance)) {
          return sourceDistance[2].toLowerCase() === 'm' ? distance / 1000 : distance;
        }
      }
    }

    const propertyCoordinates = getPropertyCoordinates(property);
    const college = getCollege(collegeId);
    const collegeCoordinates = getCoordinates(college);

    if (propertyCoordinates && collegeCoordinates) {
      const radians = degrees => degrees * Math.PI / 180;
      const [lat1, lon1] = propertyCoordinates.map(radians);
      const [lat2, lon2] = collegeCoordinates.map(radians);
      const deltaLat = lat2 - lat1;
      const deltaLon = lon2 - lon1;
      const a = Math.sin(deltaLat / 2) ** 2 +
        Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
      return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    return null;
  }

  function getCommuteEstimate(property, collegeId) {
    const distanceKm = getDistanceKm(property, collegeId);
    if (distanceKm === null) return null;
    const walkingMinutes = Math.max(1, Math.round(distanceKm / WALKING_SPEED_KMH * 60));
    const fareLow = Math.round((20 + distanceKm * 12) * 2 / 5) * 5;
    const fareHigh = Math.round((30 + distanceKm * 18) * 2 / 5) * 5;
    const distanceLabel = distanceKm.toFixed(2).replace(/\.?0+$/, '');
    return {
      distance: `${distanceLabel} km`,
      walkingTime: `${walkingMinutes} min`,
      dailyFare: `₹${fareLow}–₹${fareHigh}`,
      approximate: !getCoordinates(property)
    };
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[character]);
  }

  function getLeaflet() {
    return window.L || null;
  }

  function addBaseTiles(map, leaflet, container) {
    const layer = leaflet.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri'
    }).addTo(map);

    if (container) {
      let tileErrShown = false;
      layer.on('tileerror', () => {
        if (tileErrShown || container.querySelector('.map-tile-fallback-banner')) return;
        tileErrShown = true;
        const banner = document.createElement('div');
        banner.className = 'map-tile-fallback-banner';
        banner.innerHTML = `
          <span>🗺️ Map tiles unavailable offline — pins remain active</span>
          <button type="button" class="btn btn-outline btn-sm">🔄 Retry</button>
        `;
        banner.querySelector('button').addEventListener('click', () => {
          banner.remove();
          tileErrShown = false;
          layer.redraw();
        });
        container.appendChild(banner);
      });
    }
    return layer;
  }

  function createIcon(leaflet, kind) {
    return leaflet.divIcon({
      className: `rentdirect-map-pin rentdirect-map-pin-${kind}`,
      html: '<span></span>',
      iconSize: [20, 20],
      iconAnchor: [10, 10],
      popupAnchor: [0, -10]
    });
  }

  function addCollegeMarkers(map, leaflet, selectedCollegeId, layer = map) {
    const collegeIcon = createIcon(leaflet, 'college');
    const markers = [];
    (window.RENTDIRECT_CONFIG?.COLLEGES || []).forEach(college => {
      const coordinates = getCoordinates(college);
      if (!coordinates) return;
      const selected = college.id === selectedCollegeId;
      const marker = leaflet.marker(coordinates, { icon: collegeIcon, zIndexOffset: selected ? 1000 : 0 })
        .bindPopup(`<strong>${escapeHtml(college.shortName || college.name)}</strong><br>${escapeHtml(college.location)}<br><span>College campus · approximate pin</span>`);
      marker.collegeId = college.id;
      marker.addTo(layer);
      markers.push(marker);
    });
    return markers;
  }

  function setMapUnavailable(container, message) {
    if (container) {
      container.innerHTML = `<p class="map-unavailable">${escapeHtml(message)}</p>`;
    }
    return null;
  }

  function enableScrollSafeMap(map, container) {
    if (!container) return;

    // Ensure container allows native vertical page scrolling by default
    container.style.touchAction = 'pan-y';

    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.innerWidth <= 768;

    // On touch/mobile devices, disable dragging initially to protect vertical scroll
    if (isTouch) {
      map.dragging.disable();
      if (map.touchZoom) map.touchZoom.disable();
    }

    if (container.querySelector('.map-scroll-guard-btn')) return;

    const guardBtn = document.createElement('button');
    guardBtn.className = 'map-scroll-guard-btn';
    guardBtn.setAttribute('type', 'button');
    guardBtn.setAttribute('aria-label', 'Toggle interactive map navigation');
    guardBtn.innerHTML = '<span>👆 Tap to explore map</span>';

    let isInteracting = false;

    function activateMap(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      isInteracting = true;
      map.dragging.enable();
      if (map.touchZoom) map.touchZoom.enable();
      container.style.touchAction = 'none';
      container.classList.add('map-interacting');
      guardBtn.innerHTML = '<span>🔒 Lock map (scroll page)</span>';
      guardBtn.classList.add('active');
    }

    function deactivateMap() {
      if (!isInteracting) return;
      isInteracting = false;
      map.dragging.disable();
      if (map.touchZoom) map.touchZoom.disable();
      container.style.touchAction = 'pan-y';
      container.classList.remove('map-interacting');
      guardBtn.innerHTML = '<span>👆 Tap to explore map</span>';
      guardBtn.classList.remove('active');
    }

    guardBtn.addEventListener('click', (e) => {
      if (isInteracting) {
        deactivateMap();
      } else {
        activateMap(e);
      }
    });

    // Touch or click outside the map releases focus and re-enables effortless page scrolling
    document.addEventListener('touchstart', (e) => {
      if (isInteracting && !container.contains(e.target)) {
        deactivateMap();
      }
    }, { passive: true });

    document.addEventListener('mousedown', (e) => {
      if (isInteracting && !container.contains(e.target)) {
        deactivateMap();
      }
    });

    container.appendChild(guardBtn);

    window.addEventListener('resize', () => {
      map.invalidateSize();
    }, { passive: true });
  }

  function createListingsMap(container, properties, selectedCollegeId) {
    const leaflet = getLeaflet();
    if (!leaflet) return setMapUnavailable(container, 'The map could not load. Check your connection and refresh the page.');

    let state = listingsMaps.get(container);
    if (!state) {
      const map = leaflet.map(container, { scrollWheelZoom: false }).setView(MAP_CENTER, 11);
      addBaseTiles(map, leaflet, container);
      const markerLayer = leaflet.layerGroup().addTo(map);
      state = { map, markerLayer };
      listingsMaps.set(container, state);
      enableScrollSafeMap(map, container);
    }

    const { map, markerLayer } = state;
    if (map.getContainer() !== container) return null;
    markerLayer.clearLayers();
    const markers = addCollegeMarkers(map, leaflet, selectedCollegeId, markerLayer);
    const propertyIcon = createIcon(leaflet, 'property');

    properties.forEach(property => {
      const coordinates = getPropertyCoordinates(property);
      const title = escapeHtml(property.title || 'PG listing');
      const href = `property-details.html?id=${encodeURIComponent(property.id)}`;
      const marker = leaflet.marker(coordinates, { icon: propertyIcon })
        .bindPopup(`<strong>${title}</strong><br>${escapeHtml(property.address || '')}<br><span>Approximate listing pin</span><br><a href="${href}">View listing →</a>`);
      marker.addTo(markerLayer);
      markers.push(marker);
    });

    const selectedCollege = selectedCollegeId && selectedCollegeId !== 'all' ? getCollege(selectedCollegeId) : null;
    const selectedCollegeCoords = getCoordinates(selectedCollege);

    if (selectedCollegeCoords) {
      map.flyTo(selectedCollegeCoords, 14, { duration: 0.75 });
    } else if (markers.length) {
      const bounds = leaflet.featureGroup(markers).getBounds();
      if (bounds.isValid()) map.fitBounds(bounds.pad(0.12), { maxZoom: 12 });
    }
    return map;
  }

  function createPropertyMap(container, property) {
    const leaflet = getLeaflet();
    if (!leaflet) return setMapUnavailable(container, 'The map could not load. Check your connection and refresh the page.');
    const coordinates = getPropertyCoordinates(property);

    const map = leaflet.map(container, { scrollWheelZoom: false }).setView(coordinates, 15);
    addBaseTiles(map, leaflet, container);
    const propertyIcon = createIcon(leaflet, 'property');
    const propertyMarker = leaflet.marker(coordinates, { icon: propertyIcon })
      .bindPopup(`<strong>${escapeHtml(property.title || 'PG listing')}</strong><br>${escapeHtml(property.address || '')}<br><span>Approximate listing pin</span>`)
      .addTo(map);
    const collegeMarkers = addCollegeMarkers(map, leaflet, property.collegeId);
    const selectedCollegeMarker = collegeMarkers.find(marker => marker.collegeId === property.collegeId);
    if (selectedCollegeMarker) {
      const bounds = leaflet.featureGroup([propertyMarker, selectedCollegeMarker]).getBounds();
      map.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 });
    }
    enableScrollSafeMap(map, container);
    return map;
  }

  window.RentDirectMap = {
    createListingsMap,
    createPropertyMap,
    hasCoordinates: location => Boolean(getCoordinates(location) || getPropertyCoordinates(location)),
    getDistanceKm,
    getCommuteEstimate
  };
})();
