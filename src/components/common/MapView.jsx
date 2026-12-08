import { useEffect, useMemo, useState } from 'react';
import { Alert, Box, CircularProgress, Typography } from '@mui/material';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { configService } from '../../services/sbms';

/** Addis Ababa (Bole) — a sensible default when no coordinates are known. */
export const DEFAULT_MAP_CENTER = [9.0192, 38.7525];

let configPromise = null;

/**
 * The public map configuration is fetched once per session. The endpoint
 * returns a referrer-restricted MapTiler key plus ready-to-use style/tile
 * URLs; no secret is involved.
 */
export function loadMapConfig() {
  if (!configPromise) {
    configPromise = configService.maps().catch((error) => {
      configPromise = null;
      throw error;
    });
  }
  return configPromise;
}

const pinIcon = (selected) =>
  L.divIcon({
    className: 'sbms-map-pin',
    html: `<span style="display:block;width:${selected ? 22 : 16}px;height:${
      selected ? 22 : 16
    }px;border-radius:50%;background:${selected ? '#0f766e' : '#14b8a6'};border:${
      selected ? 3 : 2
    }px solid #ffffff;box-shadow:0 1px 4px rgba(15,23,42,.45);"></span>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -10],
  });

function Recenter({ center, zoom }) {
  const map = useMap();
  const lat = center?.[0];
  const lng = center?.[1];
  useEffect(() => {
    if (lat == null || lng == null) return;
    map.setView([lat, lng], zoom, { animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng, zoom]);
  return null;
}

function ClickToPick({ onPick }) {
  useMapEvents({
    click(event) {
      onPick?.(Number(event.latlng.lat), Number(event.latlng.lng));
    },
  });
  return null;
}

/**
 * Shared MapTiler-backed Leaflet map.
 *
 * - `markers`: [{ id, lat, lng, label, onClick }]
 * - `pick` + `onPick`: enables click/drag pin selection for booking locations
 * - `center`: [lat, lng]; defaults to the first marker or Addis Ababa
 */
const MapView = ({
  markers = [],
  center,
  zoom = 12,
  height = 320,
  onMarkerClick,
  pick,
  onPick,
  scrollWheelZoom = false,
  emptyMessage = 'Map available once the provider sets a service location.',
}) => {
  const [config, setConfig] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    loadMapConfig()
      .then((value) => {
        if (active) setConfig(value);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Map configuration unavailable');
      });
    return () => {
      active = false;
    };
  }, []);

  const usableMarkers = useMemo(
    () =>
      markers
        .map((marker) => ({
          ...marker,
          lat: Number(marker.lat),
          lng: Number(marker.lng),
        }))
        .filter(
          (marker) =>
            Number.isFinite(marker.lat) && Number.isFinite(marker.lng),
        ),
    [markers],
  );

  const resolvedCenter = useMemo(() => {
    if (center && Number.isFinite(Number(center[0])) && Number.isFinite(Number(center[1]))) {
      return [Number(center[0]), Number(center[1])];
    }
    if (usableMarkers.length) return [usableMarkers[0].lat, usableMarkers[0].lng];
    return DEFAULT_MAP_CENTER;
  }, [center, usableMarkers]);

  if (error) {
    return <Alert severity="warning">{error}</Alert>;
  }

  if (!config) {
    return (
      <Box
        sx={{
          height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1.5,
          bgcolor: 'action.hover',
          borderRadius: 2,
        }}
      >
        <CircularProgress size={22} />
        <Typography variant="body2" color="text.secondary">
          Loading map…
        </Typography>
      </Box>
    );
  }

  if (!config.configured || !config.tiles_url) {
    return (
      <Box
        sx={{
          height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'action.hover',
          borderRadius: 2,
          px: 3,
          textAlign: 'center',
        }}
      >
        <Typography variant="body2" color="text.secondary">
          {emptyMessage}
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        height,
        width: '100%',
        borderRadius: 2,
        overflow: 'hidden',
        border: 1,
        borderColor: 'divider',
        '& .leaflet-container': { fontFamily: 'inherit', height: '100%' },
      }}
    >
      <MapContainer
        center={resolvedCenter}
        zoom={zoom}
        scrollWheelZoom={scrollWheelZoom}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url={config.tiles_url}
          attribution={config.attribution}
          maxZoom={20}
        />
        <Recenter center={resolvedCenter} zoom={zoom} />
        {onPick && <ClickToPick onPick={onPick} />}
        {usableMarkers.map((marker) => (
          <Marker
            key={marker.id ?? `${marker.lat},${marker.lng}`}
            position={[marker.lat, marker.lng]}
            icon={pinIcon(false)}
            eventHandlers={{
              click: () => {
                onMarkerClick?.(marker);
                marker.onClick?.(marker);
              },
            }}
          >
            {marker.label && <Popup>{marker.label}</Popup>}
          </Marker>
        ))}
        {pick && Number.isFinite(Number(pick.lat)) && Number.isFinite(Number(pick.lng)) && (
          <Marker
            position={[Number(pick.lat), Number(pick.lng)]}
            icon={pinIcon(true)}
            draggable={Boolean(onPick)}
            eventHandlers={{
              dragend: (event) => {
                const point = event.target.getLatLng();
                onPick?.(Number(point.lat), Number(point.lng));
              },
            }}
          >
            <Popup>Selected location</Popup>
          </Marker>
        )}
      </MapContainer>
    </Box>
  );
};

export default MapView;
