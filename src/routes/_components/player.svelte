<script lang="ts">
    import { browserInteract } from "../_hooks/browser-interact.svelte";
	import Lyric from "./lyric.svelte";
	import ShowActive from "./show-active.svelte";
	import SideScroll from "./side-scroll.svelte";
	import SongItem from "./song-item.svelte";

	let { songs }: { songs: Song[] } = $props();

	let index = $state<number>();
	let init = $state(false);

	let audioRef = $state<HTMLAudioElement>();

	let currentSong = $derived(
		index != undefined ? (songs || [])[index] : undefined,
	);

	const setSong = (v: number) => {
		index = v;
	};

	browserInteract({
		get audioRef() {return audioRef},
		get currentSong() {return currentSong},
		get index() {return index},
		set index(v) { index = v; }
	})

	$effect(() => {
		index = +(localStorage.getItem("index") || "") || 0;
	});

</script>

<svelte:head>
	<title>{currentSong?.name || "hehe"}</title>
</svelte:head>

<audio
	bind:this={audioRef}
	class="sticky top-1"
	onloadedmetadata={(event) => {
		if (!init) {
			return (init = true);
		}
		(event.target as HTMLAudioElement).play();
		localStorage.setItem("index", index + "");
	}}
	onended={() => index != undefined && (index += 1)}
	src={currentSong ? currentSong.song_url : ""}
	controls
></audio>

<div class="pt-10 space-y-2 pl-2 pb-[50%]">
	{#each songs as song, i (song.id)}
		<SongItem
			active={currentSong?.id == song.id}
			setSong={() => setSong(i)}
			{song}
		/>
	{/each}
</div>

<SideScroll />

<ShowActive />
<Lyric {currentSong} />
