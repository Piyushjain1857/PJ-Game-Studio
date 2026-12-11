// Wait till the browser is ready to render the game (avoids glitches)
window.requestAnimationFrame(function () {
  new GameManager(4, KeyboardInputManager, HTMLActuator, LocalStorageManager);
  if (window.PJShared && window.PJShared.SDK) {
    window.PJShared.SDK.notifyParentReady('pj-merge-2048');
  }
  if (window.PJShared && window.PJShared.Core) {
    window.PJShared.Core.registerStopHandler(function () {});
  }
});
