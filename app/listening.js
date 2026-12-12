// Blind questions use a keyboard-operable control without a clock, file name or
// timeline. Reference recordings keep their native controls and natural timing.
function pauseAudio(root, except) {
  for (const audio of root.querySelectorAll('audio')) {
    if (audio !== except && !audio.paused) audio.pause();
  }
}
document.addEventListener('play', event => {
  if (event.target instanceof HTMLAudioElement) pauseAudio(document, event.target);
}, true);

function bindClips(root) {
  for (const audio of root.querySelectorAll('audio[data-clip]')) {
    const button = document.createElement('button');
    const name = audio.dataset.clip || '录音';
    button.type = 'button';
    button.className = 'btn play-clip';
    audio.before(button);
    function label(verb, playing = false) {
      button.classList.toggle('playing', playing);
      button.textContent = verb + (audio.dataset.clip ? ' ' : '') + name;
    }
    label('播放');
    audio.addEventListener('play', () => label('暂停', true));
    audio.addEventListener('pause', () => label(audio.ended ? '重听' : '继续播放'));
    audio.addEventListener('ended', () => label('重听'));
    audio.addEventListener('error', () => label('重试播放'));
    button.onclick = async () => {
      if (!audio.paused) {
        audio.pause();
        return;
      }
      if (audio.error) audio.load();
      try {
        await audio.play();
      } catch (error) {
        // Some browsers reject play() without dispatching a media error.
        if (error.name !== 'AbortError' && audio.isConnected && !audio.error) {
          audio.dispatchEvent(new Event('error'));
        }
      }
    };
  }
}
