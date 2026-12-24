import { useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin } from 'lucide-react';

interface ClinicMapProps {
  clinicName: string;
  address: string;
  coordinates: { lat: number; lng: number };
  phone: string;
}

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

export default function ClinicMap({ clinicName, address, coordinates, phone }: ClinicMapProps) {
  const [infoOpen, setInfoOpen] = useState(true);
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${coordinates.lat},${coordinates.lng}`;

  if (!MAPS_API_KEY) {
    return (
      <div className="relative h-[360px] w-full overflow-hidden rounded-xl border border-[#E4E2DA] bg-[#F2F1EC] flex flex-col items-center justify-center p-8 text-center">
        <MapPin className="h-8 w-8 text-[#134E4A] mb-3" />
        <p className="font-serif text-xl text-[#1C2423] mb-1">{clinicName}</p>
        <p className="text-sm text-[#5A6562] max-w-sm mb-4">{address}</p>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg bg-[#134E4A] px-4 py-2 text-sm font-medium text-white hover:bg-[#0F3D3A] transition-colors"
        >
          Open in Google Maps
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    );
  }

  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl border border-[#E4E2DA] bg-[#F2F1EC]">
      <APIProvider apiKey={MAPS_API_KEY} language="en" region="US">
        <GoogleMap
          style={{ width: '100%', height: '100%' }}
          defaultCenter={coordinates}
          defaultZoom={15}
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          gestureHandling="cooperative"
          disableDefaultUI={false}
          streetViewControl={false}
          mapTypeControl={false}
        >
          <AdvancedMarker
            position={coordinates}
            title={clinicName}
            onClick={() => setInfoOpen(true)}
          >
            <Pin background="#134E4A" borderColor="#FFFFFF" glyphColor="#FFFFFF" />
          </AdvancedMarker>
          {infoOpen && (
            <InfoWindow
              position={coordinates}
              onCloseClick={() => setInfoOpen(false)}
              headerContent={
                <span className="font-sans text-xs font-semibold text-[#1C2423]">{clinicName}</span>
              }
            >
              <div className="max-w-[210px] space-y-1.5 text-xs text-[#5A6562]">
                <p>{address}</p>
                <p className="font-mono text-[#1C2423]">{phone}</p>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#134E4A] underline underline-offset-2"
                >
                  Get directions
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </APIProvider>
    </div>
  );
}
