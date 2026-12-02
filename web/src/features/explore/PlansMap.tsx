import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { Link } from "react-router-dom";
import { price } from "@/domain/format";
import type { PlanCard } from "@/domain/types";
import styles from "./PlansMap.module.css";

function pin(label: string) {
  return L.divIcon({
    className: styles.pinWrap,
    html: `<span class="${styles.pin}">${label}</span>`,
    iconSize: [64, 34],
    iconAnchor: [32, 34],
  });
}

function FitPins({ plans }: { plans: PlanCard[] }) {
  const map = useMap();
  useEffect(() => {
    if (plans.length === 0) return;
    const bounds = L.latLngBounds(plans.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 });
  }, [map, plans]);
  return null;
}

export default function PlansMap({ plans }: { plans: PlanCard[] }) {
  return (
    <div className={styles.wrap}>
      <MapContainer center={[4.645, -74.065]} zoom={12} scrollWheelZoom={false} className={styles.map}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />
        <FitPins plans={plans} />
        {plans.map((plan) => (
          <Marker key={plan.id} position={[plan.lat, plan.lng]} icon={pin(`$${Math.round(plan.final_price / 1000)} mil`)} title={plan.title}>
            <Popup>
              <strong style={{ display: "block", marginBottom: 4 }}>{plan.title}</strong>
              <span style={{ display: "block", marginBottom: 8 }}>
                {plan.zone} con precio final de {price(plan.final_price)}
              </span>
              <Link to={`/plan/${plan.slug}`}>Ver plan</Link>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
