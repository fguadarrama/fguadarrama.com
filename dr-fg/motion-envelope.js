/* Sine velocity envelope, integrated into continuous displacement.
   3s gives braking and acceleration gentle endpoints, without a speed jump.
   easeInOutSine: https://easings.net/#easeInOutSine
   Retarget from the current speed when interrupted. */
(() => {
  'use strict';
  window.MotionEnvelope=class {
    constructor(value=1,duration=3000){
      this.value=this.from=this.target=value;this.duration=duration;this.start=0;this.active=false;
    }
    sample(now){
      if(!this.active)return this.value;
      const progress=Math.max(0,Math.min(1,(now-this.start)/this.duration));
      const eased=(1-Math.cos(Math.PI*progress))/2;
      this.value=this.from+(this.target-this.from)*eased;
      if(progress===1){this.value=this.target;this.active=false;}
      return this.value;
    }
    set(target,now,immediate=false){
      this.sample(now);
      if(target===this.target&&(!immediate||!this.active))return;
      this.from=this.value;this.target=target;this.start=now;
      this.active=!immediate&&this.value!==target;
      if(!this.active)this.value=target;
    }
  };
})();
