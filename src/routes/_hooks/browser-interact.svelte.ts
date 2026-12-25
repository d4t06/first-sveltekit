type Props = {
	audioRef: HTMLAudioElement | undefined;
	index: number | undefined;
	currentSong: Song | undefined
};

export function browserInteract(option: Props) {


	const indexAction = (action: "prev" | "next") =>
		option.index ? (action == "prev" ? (option.index -= 1) : (option.index += 1)) : null;

	$effect(() => {
		const updatePositionState = () => {
			if (option.audioRef)
				if (!isNaN(option.audioRef.duration) && isFinite(option.audioRef.duration)) {
					// Guard against NaN/Infinity before audio metadata finishes loading
					navigator.mediaSession.setPositionState({
						duration: option.audioRef.duration,
						playbackRate: option.audioRef.playbackRate || 1,
						position: Math.min(option.audioRef.currentTime, option.audioRef.duration),
					});
				}
		};

		// 3. Helper to keep play/pause icon accurate on iOS
		const updatePlaybackState = () => {
			navigator.mediaSession.playbackState = option.audioRef?.paused
				? "paused"
				: "playing";
			updatePositionState();
		};

		if (option.index && option.currentSong && option.audioRef) {
			// 1. Update browser notification/flyout metadata
			navigator.mediaSession.metadata = new MediaMetadata({
				title: option.currentSong?.name,
				artist: option.currentSong?.singers[0].name,
				artwork: option.currentSong?.image_url
					? [
						{
							src: option.currentSong.image_url,
							sizes: "512x512",
							type: "image/png",
						},
					]
					: [],
			});

			// 2. Register action handlers
			// Passing null if onPrev/onNext are undefined disables the button in the browser UI
			navigator.mediaSession.setActionHandler("play", () => {
				option.audioRef ? option.audioRef.play() : null;
			});

			navigator.mediaSession.setActionHandler("pause", () => {
				option.audioRef ? option.audioRef.pause() : null;
			});
			navigator.mediaSession.setActionHandler("previoustrack", () =>
				indexAction("prev"),
			);
			navigator.mediaSession.setActionHandler("nexttrack", () =>
				indexAction("next"),
			);

			try {
				navigator.mediaSession.setActionHandler("seekto", (details) => {
					if (option.audioRef && details.seekTime)
						if (details.fastSeek && "fastSeek" in option.audioRef) {
							option.audioRef.fastSeek(details.seekTime);
						} else {
							option.audioRef.currentTime = details.seekTime;
						}
					updatePositionState();
				});
			} catch (error) {
				// Fallback for older browsers that throw on 'seekto'
				console.warn("seekto not supported");
			}

			option.audioRef.addEventListener("loadedmetadata", updatePositionState);
			option.audioRef.addEventListener("durationchange", updatePositionState);
			option.audioRef.addEventListener("ratechange", updatePositionState);
			option.audioRef.addEventListener("play", updatePlaybackState);
			option.audioRef.addEventListener("pause", updatePlaybackState);
			option.audioRef.addEventListener("seeked", updatePositionState);
		}

		// 3. Cleanup handlers when song changes or component unmounts
		return () => {
			navigator.mediaSession.setActionHandler("previoustrack", null);
			navigator.mediaSession.setActionHandler("nexttrack", null);
			navigator.mediaSession.setActionHandler("play", null);
			navigator.mediaSession.setActionHandler("pause", null);

			try {
				navigator.mediaSession.setActionHandler("seekto", null);
			} catch (e) {}

			if (option.audioRef) {
				option.audioRef.removeEventListener("loadedmetadata", updatePositionState);
				option.audioRef.removeEventListener("durationchange", updatePositionState);
				option.audioRef.removeEventListener("ratechange", updatePositionState);
				option.audioRef.removeEventListener("play", updatePlaybackState);
				option.audioRef.removeEventListener("pause", updatePlaybackState);
				option.audioRef.removeEventListener("seeked", updatePositionState);
			}
		};
	});
}
