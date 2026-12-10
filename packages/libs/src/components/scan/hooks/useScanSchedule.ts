import { useEffect, useRef, useState } from "react";
import { AuthAPI } from "../../../api/auth";
import { useScanStore } from "../../../stores/scan-store";
import type {
	ScanScheduleSettings,
	SchedulerStatus,
} from "../../../types/scanScheduleSettings";
import { createApiUrl } from "../../../utils/api";
import type { Message } from "../types";
import { toSafeDate } from "../utils/timeFormatters";

type DateFields =
	| "nextExecution"
	| "lastExecution"
	| "currentExecutionStartTime";
type ScheduleStatusResponse = Record<DateFields, string | null> &
	Omit<SchedulerStatus, DateFields>;

type ScheduleResponse =
	| {
			success: true;
			settings: ScanScheduleSettings;
			status: ScheduleStatusResponse;
	  }
	| { success?: false; message?: string | string[]; error?: string };

async function requestSchedule(options: RequestInit = {}) {
	const response = await fetch(createApiUrl("/scan/schedule"), {
		...options,
		headers: {
			...AuthAPI.getAuthHeaders(),
			...(options.body && { "Content-Type": "application/json" }),
		},
	});
	const data: ScheduleResponse = await response.json();
	if (!response.ok || data.success !== true) {
		const message =
			data.success === true ? undefined : (data.message ?? data.error);
		throw new Error(
			Array.isArray(message)
				? message.join("、")
				: (message ?? "スケジュール設定を取得できませんでした"),
		);
	}
	return {
		settings: data.settings,
		status: {
			...data.status,
			nextExecution: toSafeDate(data.status.nextExecution),
			lastExecution: toSafeDate(data.status.lastExecution),
			currentExecutionStartTime: toSafeDate(
				data.status.currentExecutionStartTime,
			),
		},
	};
}

function formatError(error: unknown, message: string): Message {
	return {
		type: "error",
		text: error instanceof Error ? error.message : message,
	};
}

export function useScanSchedule() {
	const [settings, setSettings] = useState<ScanScheduleSettings | null>(null);
	const [status, setStatus] = useState<SchedulerStatus | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [message, setMessage] = useState<Message | null>(null);
	const [reloads, setReloads] = useState(0);
	const saveRequest = useRef<AbortController | null>(null);

	useEffect(() => {
		const controller = new AbortController();
		const { signal } = controller;
		setIsLoading(true);
		setMessage(null);
		void requestSchedule({ signal })
			.then((data) => {
				if (signal.aborted) return;
				setSettings(data.settings);
				setStatus(data.status);
			})
			.catch((error: unknown) => {
				if (!signal.aborted)
					setMessage(formatError(error, "設定の読み込みに失敗しました"));
			})
			.finally(() => {
				if (!signal.aborted) setIsLoading(false);
			});
		return () => controller.abort();
	}, [reloads]);

	useEffect(() => {
		if (isLoading) return;
		let pending: AbortController | undefined;
		const unsubscribe = useScanStore.subscribe((state, previous) => {
			if (
				state.scheduleRevision === previous.scheduleRevision &&
				(!state.isConnected || previous.isConnected)
			)
				return;
			pending?.abort();
			const controller = new AbortController();
			pending = controller;
			void requestSchedule({ signal: controller.signal })
				.then((data) => {
					if (!controller.signal.aborted) setStatus(data.status);
				})
				.catch((error: unknown) => {
					if (!controller.signal.aborted)
						setMessage(formatError(error, "走査状態の更新に失敗しました"));
				});
		});
		return () => {
			unsubscribe();
			pending?.abort();
		};
	}, [isLoading]);

	useEffect(() => () => saveRequest.current?.abort(), []);

	const saveSettings = async () => {
		if (!settings || saveRequest.current) return;
		const controller = new AbortController();
		saveRequest.current = controller;
		setIsSaving(true);
		setMessage(null);
		try {
			const data = await requestSchedule({
				method: "POST",
				body: JSON.stringify(settings),
				signal: controller.signal,
			});
			if (controller.signal.aborted) return;
			setSettings(data.settings);
			setStatus(data.status);
			setMessage({ type: "success", text: "スケジュール設定を保存しました" });
		} catch (error) {
			if (!controller.signal.aborted)
				setMessage(formatError(error, "設定の保存に失敗しました"));
		} finally {
			if (!controller.signal.aborted) setIsSaving(false);
			saveRequest.current = null;
		}
	};

	const updateSetting = <K extends keyof ScanScheduleSettings>(
		key: K,
		value: ScanScheduleSettings[K],
	) => {
		setSettings((previous) => previous && { ...previous, [key]: value });
	};

	return {
		settings,
		status,
		isLoading,
		isSaving,
		message,
		saveSettings,
		updateSetting,
		reload: () => setReloads((count) => count + 1),
	};
}
