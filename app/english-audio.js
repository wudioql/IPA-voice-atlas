// Static vocabulary, phonetic labels and local source-backed reference players.
const enAudioWords={
  sheep:{ipa:'/ʃip/',vowel:'i',pair:'ship'},
  ship:{ipa:'/ʃɪp/',vowel:'ih',pair:'sheep'},
  seat:{ipa:'/sit/',vowel:'i',pair:'sit'},
  sit:{ipa:'/sɪt/',vowel:'ih',pair:'seat'},
  beat:{ipa:'/bit/',vowel:'i',pair:'bit'},
  bit:{ipa:'/bɪt/',vowel:'ih',pair:'beat'},
  feel:{ipa:'/fil/',vowel:'i',pair:'fill'},
  fill:{ipa:'/fɪl/',vowel:'ih',pair:'feel'}
};
function enDemo(word){return `<div class="audio-box"><div class="audio-title"><span>${word} ${enAudioWords[word].ipa}</span><span class="subtle">美式英语词例</span></div><audio controls preload="none" src="${audioSrc('en-'+word)}">浏览器不支持音频</audio></div>`}
