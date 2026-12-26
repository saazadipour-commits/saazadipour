/**
 * Azadipour — Global Network Globe
 * Homepage-only interactive 3D map.
 *
 * The globe libraries are loaded with defer from the document head, so downloads begin
 * during initial HTML parsing. Initialization starts as soon as the DOM is ready.
 */

document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    const globeContainer = document.getElementById("globeViz");
    const loading = document.getElementById("mapLoading");

    if (!globeContainer) return;

    const hideLoading = () => {
        if (!loading || loading.dataset.hidden === "true") return;
        loading.dataset.hidden = "true";
        loading.style.opacity = "0";
        loading.style.pointerEvents = "none";
        window.setTimeout(() => {
            loading.style.display = "none";
        }, 550);
    };

    const showLoadingError = (message) => {
        if (!loading) return;
        loading.innerHTML = '<span style="color:var(--muted);font-size:10px;letter-spacing:1px;"></span>';
        loading.querySelector("span").textContent = message;
        window.setTimeout(hideLoading, 2500);
    };

    if (typeof window.Globe !== "function" || typeof window.THREE === "undefined") {
        showLoadingError("NETWORK VISUALIZATION UNAVAILABLE");
        return;
    }

    // Yield two frames so the initial page content can paint before WebGL setup begins.
    window.requestAnimationFrame(() => {
        window.requestAnimationFrame(initializeGlobe);
    });

    function initializeGlobe() {
        let world;
        let globeReady = false;

        const loadingTimeout = window.setTimeout(() => {
            if (!globeReady) showLoadingError("NETWORK VISUALIZATION IS TAKING LONGER THAN EXPECTED");
        }, 15000);

        const createPoint = (lat, lng, type, name) => ({ lat, lng, type, name });

        // Strategic bases retained from both previous map implementations.
        const omanHub = createPoint(23.588, 58.383, "A", "Oman — Strategic Hub");
        const germanyHub = createPoint(52.520, 13.405, "A", "Germany — Strategic Hub");
        const northAmericaHub = createPoint(40.712, -74.006, "A", "North American Hub");
        const chinaHub = createPoint(39.904, 116.407, "A", "China — Strategic Hub");

        // Supplier locations retained from both previous map implementations.
        const suppliers = [
            createPoint(25.033, 121.565, "C", "Taiwan"),
            createPoint(22.543, 114.057, "C", "Shenzhen"),
            createPoint(37.774, -122.419, "C", "San Francisco"),
            createPoint(31.230, 121.473, "C", "Shanghai"),
            createPoint(47.376, 8.541, "C", "Zurich"),
            createPoint(46.204, 6.143, "C", "Geneva"),
            createPoint(46.948, 7.447, "C", "Bern")
        ];

        // Existing regional hospital markers are retained and deduplicated by location.
        const gccHospitals = [
            createPoint(24.713, 46.675, "H", "Riyadh"),
            createPoint(25.285, 51.531, "H", "Doha"),
            createPoint(25.204, 55.270, "H", "Dubai"),
            createPoint(24.453, 54.377, "H", "Abu Dhabi"),
            createPoint(29.375, 47.977, "H", "Kuwait City"),
            createPoint(26.228, 50.586, "H", "Bahrain"),
            createPoint(17.015, 54.092, "H", "Oman"),
            createPoint(24.207, 55.744, "H", "Al Ain")
        ];

        const europeHospitals = [
            createPoint(48.856, 2.352, "H", "Paris"),
            createPoint(51.507, -0.127, "H", "London"),
            createPoint(41.902, 12.496, "H", "Rome")
        ];

        const americasHospitals = [
            createPoint(40.712, -74.006, "H", "New York"),
            createPoint(34.052, -118.243, "H", "Los Angeles"),
            createPoint(43.653, -79.383, "H", "Toronto")
        ];

        const chinaHospitals = [
            createPoint(39.904, 116.407, "H", "Beijing"),
            createPoint(31.230, 121.473, "H", "Shanghai")
        ];

        // Additional markers from the former inline map are also retained.
        const additionalHospitals = [
            createPoint(21.485, 39.197, "H", "Jeddah"),
            createPoint(26.420, 50.103, "H", "Dammam"),
            createPoint(21.422, 39.826, "H", "Makkah"),
            createPoint(25.291, 51.367, "H", "Qatar"),
            createPoint(23.129, 113.264, "H", "Guangzhou"),
            createPoint(30.572, 104.066, "H", "Chengdu")
        ];

        const allHospitalPoints = [
            ...gccHospitals,
            ...europeHospitals,
            ...americasHospitals,
            ...chinaHospitals,
            ...additionalHospitals
        ];

        // Build one marker per coordinate. If two former layers used the same coordinate,
        // retain all category names in the tooltip rather than stacking duplicate markers.
        const markerMap = new Map();
        [...[omanHub, germanyHub, northAmericaHub, chinaHub], ...suppliers, ...allHospitalPoints]
            .forEach((point) => {
                const key = point.lat.toFixed(3) + ":" + point.lng.toFixed(3);
                const existing = markerMap.get(key);

                if (existing) {
                    existing.types.add(point.type);
                    existing.names.add(point.name);
                } else {
                    markerMap.set(key, {
                        lat: point.lat,
                        lng: point.lng,
                        types: new Set([point.type]),
                        names: new Set([point.name])
                    });
                }
            });

        const markerPriority = ["A", "C", "H"];
        const markersData = Array.from(markerMap.values()).map((point) => {
            const categories = markerPriority.filter(type => point.types.has(type));
            return {
                lat: point.lat,
                lng: point.lng,
                type: categories[0] || "H",
                categories: categories,
                name: Array.from(point.names).join(" / ")
            };
        });

        const whiteArc = ["rgba(255,255,255,0.95)", "rgba(255,255,255,0.12)"];
        const goldArc = ["rgba(201,168,106,0.95)", "rgba(201,168,106,0.12)"];
        const greyArc = ["rgba(190,198,205,0.55)", "rgba(190,198,205,0.06)"];
        const arcsData = [];
        const arcKeys = new Set();

        const addArc = (start, end, color) => {
            const key = [
                start.lat.toFixed(3), start.lng.toFixed(3),
                end.lat.toFixed(3), end.lng.toFixed(3)
            ].join(":");
            if (arcKeys.has(key)) return;
            arcKeys.add(key);
            arcsData.push({
                startLat: start.lat,
                startLng: start.lng,
                endLat: end.lat,
                endLng: end.lng,
                color: color
            });
        };

        // Supplier-to-Oman links.
        suppliers.forEach(point => addArc(point, omanHub, whiteArc));

        // Strategic base links from Oman.
        [germanyHub, northAmericaHub, chinaHub].forEach(point => addArc(omanHub, point, goldArc));

        // Regional hospital links retained from both previous implementations.
        [...gccHospitals, ...additionalHospitals].forEach(point => addArc(omanHub, point, greyArc));
        europeHospitals.forEach(point => addArc(germanyHub, point, greyArc));
        americasHospitals.forEach(point => addArc(
            suppliers.find(supplier => supplier.name === "San Francisco"),
            point,
            greyArc
        ));
        chinaHospitals.forEach(point => addArc(
            suppliers.find(supplier => supplier.name === "Shenzhen"),
            point,
            greyArc
        ));

        try {
            const width = Math.max(globeContainer.clientWidth, 1);
            const height = Math.max(globeContainer.clientHeight, 1);
            const isMobile = window.matchMedia("(max-width: 767px)").matches;

            world = window.Globe({
                rendererConfig: { antialias: false, alpha: false }
            })(globeContainer)
                .globeImageUrl("https://unpkg.com/three-globe/example/img/earth-night.jpg")
                .backgroundImageUrl("https://unpkg.com/three-globe/example/img/night-sky.png")
                .backgroundColor("#000000")
                .showAtmosphere(true)
                .atmosphereColor("#87CEEB")
                .atmosphereAltitude(0.15)
                .width(width)
                .height(height)
                .onGlobeReady(() => {
                    globeReady = true;
                    window.clearTimeout(loadingTimeout);
                    hideLoading();
                });

            world.pointOfView({ lat: 25, lng: 45, altitude: 2.2 });

            world.arcsData(arcsData)
                .arcColor("color")
                .arcDashLength(0.5)
                .arcDashGap(0.12)
                .arcDashAnimateTime(2600)
                .arcStroke(0.45);

            world.htmlElementsData(markersData)
                .htmlElement((point) => {
                    const element = document.createElement("div");
                    element.className = "globe-marker";
                    if (point.type === "A") element.classList.add("marker-A");
                    else if (point.type === "C") element.classList.add("marker-C");
                    else element.classList.add("marker-H");
                    element.textContent = point.type;
                    element.title = point.name + " (" + point.categories.join(" / ") + ")";
                    element.setAttribute("role", "img");
                    element.setAttribute("aria-label", element.title);
                    return element;
                })
                .htmlAltitude(point => point.type === "A" ? 0.02 : 0.01);

            // Load country borders once. The globe, routes and markers remain visible if this
            // optional geographic boundary request fails.
            fetch("https://raw.githubusercontent.com/vasturiano/globe.gl/master/example/datasets/ne_110m_admin_0_countries.geojson", {
                cache: "force-cache",
                credentials: "omit"
            })
                .then(response => {
                    if (!response.ok) throw new Error("Country boundary request failed: " + response.status);
                    return response.json();
                })
                .then(geoData => {
                    if (!geoData || !Array.isArray(geoData.features)) {
                        throw new Error("Country boundary data is not valid GeoJSON.");
                    }
                    world.polygonsData(geoData.features)
                        .polygonCapColor(() => "rgba(0,0,0,0)")
                        .polygonSideColor(() => "rgba(0,0,0,0)")
                        .polygonStrokeColor(() => "rgba(255,255,255,0.38)")
                        .polygonAltitude(0.005);
                })
                .catch(error => {
                    console.warn("Azadipour globe: country borders could not be loaded.", error);
                });

            const controls = world.controls();
            controls.autoRotate = true;
            controls.autoRotateSpeed = isMobile ? 0.35 : 0.45;
            controls.enableZoom = true;
            controls.minDistance = 150;
            controls.enablePan = !isMobile;

            // Rendering pauses only while the map is outside the viewport or the browser tab
            // is hidden. Globe assets and map data are still requested during initial page load.
            let mapIsVisible = false;
            let pageIsVisible = !document.hidden;

            const syncRenderingState = () => {
                if (!world) return;
                if (mapIsVisible && pageIsVisible) {
                    world.resumeAnimation();
                    world.controls().autoRotate = true;
                } else {
                    world.pauseAnimation();
                }
            };

            if ("IntersectionObserver" in window) {
                const observer = new IntersectionObserver((entries) => {
                    entries.forEach(entry => {
                        mapIsVisible = entry.isIntersecting && entry.intersectionRatio > 0;
                    });
                    syncRenderingState();
                }, { threshold: 0.01 });
                observer.observe(globeContainer);
            } else {
                mapIsVisible = true;
            }

            document.addEventListener("visibilitychange", () => {
                pageIsVisible = !document.hidden;
                syncRenderingState();
            });

            let resizeTimeout;
            window.addEventListener("resize", () => {
                window.clearTimeout(resizeTimeout);
                resizeTimeout = window.setTimeout(() => {
                    const nextWidth = Math.max(globeContainer.clientWidth, 1);
                    const nextHeight = Math.max(globeContainer.clientHeight, 1);
                    world.width(nextWidth);
                    world.height(nextHeight);
                }, 180);
            }, { passive: true });

            syncRenderingState();
        } catch (error) {
            window.clearTimeout(loadingTimeout);
            console.error("Azadipour globe initialization failed:", error);
            showLoadingError("NETWORK VISUALIZATION UNAVAILABLE");
        }
    }
});
