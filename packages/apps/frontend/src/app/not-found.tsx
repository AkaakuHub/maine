import { Compass } from "lucide-react";
import { StatusPage } from "./StatusPage";

export default function NotFound() {
	return <StatusPage icon={Compass} title="ページが見つかりません" />;
}
