// Moves on the ball that no recorded clip covers: each trick, the chop after a fake shot, the curled shot, the chip, and two more first touches.
// They are written as poses in time: where the hips are, where each ankle is, how the arms are held. The legs are solved from the ankles (two bones, knee forward).
// Figure space: x to his left, y up, z the way he faces, metres and radians. Everything is written for the right foot, or for going to his left; the mirrored copy ("M") is the other way round.
import * as THREE from 'three';

/**
 * at      time of this pose in seconds
 * h       hips away from standing [x, y, z],  hr their turn [forward, to his left, lean to his right]
 * c       upper body on top of the hips, same three
 * L, R    ankles [x, y, z, toe down, foot turned to his left]
 * a, b    left and right arm [swing forward, raised sideways, elbow]
 * hd      head [down, to his left]
 * Whatever a pose leaves out runs on from the pose before to the next one that names it.
 */
export const MOVES = {
  // the roulette, turning to his left: right sole on the ball, back to the man, left sole takes it along
  roulette: [
    { at: 0, h: [0, -.05, 0], hr: [.06, 0, 0], c: [.08, .1, 0], L: [.12, .09, .10, 0, 0], R: [-.12, .20, .06, .2, 0], a: [.3, .5, .9], b: [-.2, .6, .9], hd: [.25, 0] },
    { at: .08, h: [.02, -.10, 0], hr: [-.02, .12, .04], c: [.12, .30, 0], L: [.12, .08, .04, 0, .1], R: [-.15, .33, .36, -.1, 0], a: [-.5, .9, .7], b: [.7, .8, .6], hd: [.3, 0] },
    { at: .16, h: [.03, -.11, 0], hr: [.04, .10, .05], c: [.14, .22, 0], L: [.11, .11, 0, .35, .3], R: [-.40, .32, .10, 0, -.2], a: [-.4, 1.1, .5], b: [.3, 1.1, .5], hd: [.3, .3] },
    { at: .25, h: [0, -.10, 0], hr: [.10, 0, -.02], c: [.12, 0, 0], L: [.22, .24, -.02, .1, .1], R: [-.20, .09, -.14, .1, .2], a: [.1, 1.2, .5], b: [-.1, 1.2, .5], hd: [.2, .5] },
    { at: .33, h: [-.03, -.11, 0], hr: [.06, -.06, -.05], c: [.12, -.16, 0], L: [.40, .32, -.04, 0, .2], R: [-.11, .10, 0, .3, .3], a: [.4, 1.1, .6], b: [-.4, 1, .6], hd: [.25, .3] },
    { at: .42, h: [-.02, -.09, 0], hr: [.10, -.04, -.03], c: [.14, -.10, 0], L: [.24, .27, .34, .1, 0], R: [-.13, .10, -.14, .35, .1], a: [-.3, .8, .9], b: [.5, .6, 1.1], hd: [.2, 0] },
    { at: .52, h: [0, -.06, 0], hr: [.14, 0, 0], c: [.12, .06, 0], L: [.13, .09, .26, 0, 0], R: [-.12, .26, -.36, .9, 0], a: [-.6, .4, 1.3], b: [.6, .35, 1.4], hd: [.05, 0] },
    { at: .64, L: [.12, .10, -.12, .3, 0], R: [-.11, .24, .10, .2, 0], h: [0, -.04, 0], hr: [.12, 0, 0], c: [.1, 0, 0], a: [0, .3, 1.4], b: [0, .3, 1.4], hd: [0, 0] }],
  // the step-over: the right foot goes round the front of the ball and lands wide, everything leans that way, then the left foot takes the ball off to the other side
  stepover: [
    { at: 0, h: [0, -.05, 0], hr: [.12, 0, 0], c: [.08, 0, 0], L: [.12, .08, .24, 0, 0], R: [-.12, .18, -.24, .6, 0], a: [-.4, .4, 1.2], b: [.5, .4, 1.2], hd: [.2, 0] },
    { at: .07, h: [.03, -.09, 0], hr: [.10, .10, -.03], c: [.10, .16, 0], L: [.12, .08, .02, 0, 0], R: [.07, .27, .34, .1, .3], a: [.3, .7, .9], b: [-.4, .7, .9], hd: [.3, 0] },
    { at: .13, h: [0, -.09, 0], hr: [.06, 0, .04], c: [.12, 0, .04], L: [.12, .08, -.18, .2, 0], R: [-.08, .33, .74, -.1, 0], a: [.5, .9, .7], b: [-.4, .9, .7], hd: [.3, 0] },
    { at: .20, h: [-.11, -.15, .02], hr: [.10, -.16, .17], c: [.14, -.26, .12], L: [.13, .12, -.40, .7, 0], R: [-.44, .10, .48, 0, -.3], a: [.6, .9, .6], b: [-.5, 1.1, .5], hd: [.15, -.2] },
    { at: .27, h: [-.09, -.16, 0], hr: [.12, -.08, .08], c: [.12, -.08, .02], L: [.16, .25, -.30, .7, 0], R: [-.42, .08, .16, 0, -.2], a: [.2, .8, .8], b: [-.1, .9, .7], hd: [.2, .1] },
    { at: .34, h: [.04, -.11, 0], hr: [.12, .14, -.12], c: [.10, .18, -.05], L: [.18, .24, .22, .1, -.1], R: [-.36, .09, -.14, .2, 0], a: [-.4, .7, 1], b: [.4, .7, 1], hd: [.2, .2] },
    { at: .42, h: [.05, -.08, 0], hr: [.16, .06, -.06], c: [.10, .06, 0], L: [.17, .12, .46, -.1, -.3], R: [-.26, .12, -.42, .7, 0], a: [-.6, .5, 1.2], b: [.6, .45, 1.2], hd: [.1, .1] },
    { at: .56, h: [0, -.05, 0], hr: [.12, 0, 0], c: [.08, 0, 0], L: [.12, .09, .05, 0, 0], R: [-.12, .28, -.22, .7, 0], a: [-.3, .35, 1.4], b: [.4, .35, 1.4], hd: [0, 0] }],
  // the ball roll, going to his left: the right sole drags the ball across in front of him, he hops after it
  ballroll: [
    { at: 0, h: [0, -.06, 0], hr: [.06, 0, 0], c: [.10, 0, 0], L: [.15, .08, .04, 0, 0], R: [-.14, .22, .12, .1, 0], a: [.2, .5, .9], b: [0, .5, .9], hd: [.35, 0] },
    { at: .07, h: [.02, -.10, 0], hr: [.02, .06, -.06], c: [.12, .08, -.02], L: [.10, .08, 0, 0, 0], R: [-.08, .34, .36, -.1, 0], a: [.3, .8, .6], b: [-.4, .9, .7], hd: [.4, 0] },
    { at: .15, h: [.08, -.13, 0], hr: [.03, .10, -.15], c: [.14, .10, -.06], L: [-.02, .10, -.03, .3, 0], R: [.12, .33, .36, -.05, .1], a: [.4, 1, .5], b: [-.7, 1.1, .6], hd: [.4, .2] },
    { at: .22, h: [.09, -.10, 0], hr: [.06, .12, -.15], c: [.12, .06, -.04], L: [.12, .20, -.04, .4, .1], R: [.27, .27, .30, .1, .2], a: [.2, 1, .5], b: [-.5, 1, .7], hd: [.35, .3] },
    { at: .29, h: [.05, -.12, 0], hr: [.10, .06, -.07], c: [.10, 0, 0], L: [.34, .13, .04, 0, .3], R: [.10, .10, .16, .2, .3], a: [-.1, .8, .8], b: [.1, .8, .9], hd: [.25, .2] },
    { at: .37, h: [.03, -.09, 0], hr: [.12, .04, -.03], c: [.10, .04, 0], L: [.28, .08, .12, 0, .1], R: [-.06, .16, -.04, .5, .1], a: [-.4, .5, 1.1], b: [.5, .5, 1.1], hd: [.1, .1] },
    { at: .49, h: [0, -.05, 0], hr: [.10, 0, 0], c: [.08, 0, 0], L: [.14, .08, -.05, .1, 0], R: [-.12, .24, .08, .2, 0], a: [0, .35, 1.3], b: [0, .35, 1.3], hd: [0, 0] }],
  // the drag-back: right sole on top, pulled back under him while he swings round over the other foot
  dragback: [
    { at: 0, h: [0, -.06, 0], hr: [.04, 0, 0], c: [.08, 0, 0], L: [.13, .08, .04, 0, 0], R: [-.12, .20, .14, .1, 0], a: [.2, .5, .9], b: [0, .5, .9], hd: [.4, 0] },
    { at: .07, h: [.02, -.10, -.06], hr: [-.08, 0, .02], c: [.12, 0, 0], L: [.12, .08, .06, 0, 0], R: [-.08, .34, .42, -.15, 0], a: [.6, .8, .6], b: [-.5, .8, .7], hd: [.45, 0] },
    { at: .15, h: [.03, -.16, -.06], hr: [.16, .10, .02], c: [.20, .12, 0], L: [.12, .08, .04, 0, .1], R: [-.08, .32, .10, 0, 0], a: [.2, 1.1, .5], b: [-.2, 1.1, .5], hd: [.5, .1] },
    { at: .22, h: [.02, -.16, -.02], hr: [.18, .16, 0], c: [.18, .18, 0], L: [.12, .10, .02, .3, .3], R: [-.14, .25, -.20, .3, 0], a: [-.2, 1.2, .5], b: [.3, 1, .6], hd: [.4, .3] },
    { at: .30, h: [0, -.14, 0], hr: [.20, .08, 0], c: [.14, .08, 0], L: [.14, .20, .06, .3, .1], R: [-.17, .09, -.28, .3, -.1], a: [-.3, .9, .8], b: [.4, .8, .9], hd: [.25, .2] },
    { at: .38, h: [0, -.10, .02], hr: [.26, -.04, 0], c: [.12, -.06, 0], L: [.13, .22, .38, .1, 0], R: [-.14, .11, -.42, .7, 0], a: [-.7, .5, 1.2], b: [.7, .45, 1.2], hd: [.05, 0] },
    { at: .47, h: [0, -.08, 0], hr: [.22, 0, 0], c: [.10, .04, 0], L: [.12, .09, .28, 0, 0], R: [-.12, .27, -.38, .9, 0], a: [-.6, .4, 1.3], b: [.7, .35, 1.4], hd: [0, 0] },
    { at: .58, h: [0, -.05, 0], hr: [.14, 0, 0], c: [.08, 0, 0], L: [.12, .09, -.08, .2, 0], R: [-.12, .24, .08, .2, 0], a: [0, .35, 1.4], b: [0, .35, 1.4], hd: [0, 0] }],
  // the body feint: shoulder and hip go to his right with a wide step, the ball stays, and he comes back over it
  bodyfeint: [
    { at: 0, h: [0, -.05, 0], hr: [.06, 0, 0], c: [.08, 0, 0], L: [.17, .08, 0, 0, .1], R: [-.17, .08, 0, 0, -.1], a: [.1, .5, .8], b: [.1, .5, .8], hd: [.2, 0] },
    { at: .08, h: [-.11, -.13, .02], hr: [.12, -.18, .14], c: [.12, -.24, .14], L: [.19, .08, 0, .1, .1], R: [-.40, .17, .16, 0, -.3], a: [.6, .8, .6], b: [-.5, 1.1, .5], hd: [.1, -.3] },
    { at: .17, h: [-.22, -.22, .02], hr: [.16, -.22, .20], c: [.16, -.30, .18], L: [.20, .11, -.02, .3, .1], R: [-.50, .08, .16, 0, -.4], a: [.7, 1, .5], b: [-.6, 1.3, .4], hd: [.05, -.4] },
    { at: .26, h: [-.02, -.15, 0], hr: [.12, .10, -.06], c: [.12, .14, -.06], L: [.32, .18, .10, 0, .3], R: [-.46, .09, .13, .2, -.2], a: [-.3, 1.2, .5], b: [.4, 1, .6], hd: [.15, .2] },
    { at: .35, h: [.12, -.16, 0], hr: [.12, .16, -.14], c: [.12, .16, -.10], L: [.40, .08, .10, 0, .3], R: [-.34, .11, .06, .3, -.1], a: [-.3, 1, .6], b: [.4, .9, .7], hd: [.2, .2] },
    { at: .45, h: [.05, -.08, 0], hr: [.08, .04, -.04], c: [.08, .04, 0], L: [.28, .08, .06, 0, .1], R: [-.22, .15, .04, .1, 0], a: [0, .7, .8], b: [.1, .7, .8], hd: [.1, 0] },
    { at: .56, h: [0, -.05, 0], hr: [.06, 0, 0], c: [.08, 0, 0], L: [.18, .08, .02, 0, .1], R: [-.17, .08, 0, 0, -.1], a: [.1, .45, .8], b: [.1, .45, .8], hd: [0, 0] }],
  // the chop: the leg that was drawn back to shoot comes down past the ball and hooks it across with the inside
  chop: [
    { at: 0, h: [.02, -.08, 0], hr: [.06, -.10, -.02], c: [.06, -.10, 0], L: [.13, .08, .06, 0, 0], R: [-.15, .34, -.34, .9, 0], a: [.6, 1, .5], b: [-.5, .8, .7], hd: [.3, 0] },
    { at: .06, h: [.02, -.12, .02], hr: [.10, .06, -.05], c: [.12, .06, 0], L: [.13, .08, .02, 0, 0], R: [-.16, .18, .24, .1, .2], a: [.3, 1.1, .5], b: [-.1, 1, .6], hd: [.4, 0] },
    { at: .12, h: [.04, -.17, .02], hr: [.10, .30, -.12], c: [.14, .22, -.04], L: [.13, .08, -.03, 0, .2], R: [.03, .12, .46, -.1, .9], a: [-.3, 1.2, .5], b: [.5, 1.1, .5], hd: [.4, .2] },
    { at: .19, h: [.06, -.15, 0], hr: [.12, .30, -.12], c: [.12, .16, 0], L: [.13, .11, -.12, .4, .3], R: [.18, .11, .30, 0, .8], a: [-.4, 1, .7], b: [.6, .9, .7], hd: [.25, .3] },
    { at: .27, h: [.03, -.11, 0], hr: [.16, .10, -.05], c: [.12, .04, 0], L: [.16, .24, .08, .3, 0], R: [.04, .08, .08, 0, .3], a: [-.5, .7, 1], b: [.5, .6, 1.1], hd: [.1, .1] },
    { at: .38, h: [0, -.07, 0], hr: [.16, 0, 0], c: [.08, 0, 0], L: [.13, .10, .30, 0, 0], R: [-.09, .13, -.34, .7, 0], a: [-.5, .4, 1.3], b: [.6, .4, 1.3], hd: [0, 0] }],
  // the curled shot: open hips, inside of the boot round the ball, the leg follows across the body. Contact at .30
  curl: [
    { at: 0, h: [0, -.05, 0], hr: [.06, -.10, 0], c: [.06, -.10, 0], L: [.12, .17, .32, 0, 0], R: [-.15, .24, -.34, .8, 0], a: [.3, .7, .7], b: [-.4, .6, .9], hd: [.25, 0] },
    { at: .10, h: [.03, -.10, -.04], hr: [-.02, -.36, -.08], c: [.04, -.22, -.04], L: [.14, .08, .22, 0, 0], R: [-.36, .38, -.48, 1, -.5], a: [1, 1.2, .4], b: [-.9, .8, .7], hd: [.35, .3] },
    { at: .20, h: [.05, -.12, 0], hr: [-.02, -.18, -.12], c: [.10, -.12, -.04], L: [.14, .08, .06, 0, 0], R: [-.38, .22, -.10, .4, -.9], a: [.8, 1.4, .4], b: [-.6, .9, .7], hd: [.45, .2] },
    { at: .30, h: [.05, -.10, .02], hr: [-.05, .10, -.12], c: [.12, .04, -.04], L: [.14, .08, -.06, 0, 0], R: [-.17, .12, .30, -.05, -1.1], a: [.1, 1.4, .4], b: [.1, .9, .7], hd: [.45, 0] },
    { at: .40, h: [.03, -.07, .04], hr: [-.12, .40, -.10], c: [.08, .16, 0], L: [.13, .08, -.12, .1, .1], R: [.10, .38, .66, -.2, -.6], a: [-.5, 1.3, .5], b: [.7, 1, .6], hd: [.2, -.3] },
    { at: .50, h: [.02, -.04, .05], hr: [-.10, .55, -.06], c: [.06, .14, 0], L: [.12, .11, -.10, .35, .2], R: [.26, .52, .58, .1, -.2], a: [-.8, 1.1, .6], b: [.9, .9, .7], hd: [.05, -.5] },
    { at: .62, h: [0, -.07, .02], hr: [.04, .30, -.02], c: [.06, .06, 0], L: [.12, .10, -.14, .3, .1], R: [.12, .24, .36, .1, 0], a: [-.4, .8, .8], b: [.5, .7, .9], hd: [0, -.3] },
    { at: .78, h: [0, -.05, 0], hr: [.06, .05, 0], c: [.06, 0, 0], L: [.13, .09, -.12, .2, 0], R: [-.10, .08, .18, 0, 0], a: [0, .45, .9], b: [.1, .45, .9], hd: [0, 0] }],
  // the chip: a short stab under the ball, leaning back, and the foot stays there. Contact at .26
  chip: [
    { at: 0, h: [0, -.06, 0], hr: [.10, -.05, 0], c: [.10, 0, 0], L: [.12, .10, .18, 0, 0], R: [-.14, .24, -.28, .8, 0], a: [.3, .5, .9], b: [-.4, .5, 1], hd: [.4, 0] },
    { at: .10, h: [.02, -.13, -.02], hr: [.12, -.10, -.04], c: [.14, -.06, 0], L: [.14, .08, .13, 0, 0], R: [-.18, .42, -.34, 1.3, 0], a: [.7, .9, .5], b: [-.6, .7, .8], hd: [.5, 0] },
    { at: .19, h: [.03, -.14, -.01], hr: [.04, 0, -.06], c: [.14, 0, 0], L: [.14, .08, .05, 0, 0], R: [-.18, .16, .02, .5, 0], a: [.4, 1.2, .4], b: [-.2, 1, .6], hd: [.5, 0] },
    { at: .26, h: [.03, -.13, 0], hr: [-.10, .06, -.05], c: [.08, 0, 0], L: [.14, .08, 0, 0, 0], R: [-.17, .07, .25, 0, 0], a: [.1, 1.3, .4], b: [.1, 1.2, .5], hd: [.4, 0] },
    { at: .34, h: [.02, -.09, .02], hr: [-.18, .06, -.04], c: [.04, 0, 0], L: [.13, .08, -.05, 0, 0], R: [-.15, .24, .50, -.6, 0], a: [-.1, 1.3, .5], b: [.3, 1.2, .5], hd: [.05, 0] },
    { at: .46, h: [.02, -.07, .02], hr: [-.12, .04, -.03], c: [.04, 0, 0], L: [.13, .08, -.06, 0, 0], R: [-.14, .26, .44, -.5, 0], a: [-.1, 1, .6], b: [.2, .9, .7], hd: [-.12, 0] },
    { at: .64, h: [0, -.05, 0], hr: [.05, 0, 0], c: [.06, 0, 0], L: [.13, .08, -.06, 0, 0], R: [-.13, .08, .12, 0, 0], a: [.1, .45, .8], b: [.1, .45, .8], hd: [0, 0] }],
  // a ball at hip height taken on the thigh and let down
  thigh: [
    { at: 0, h: [0, -.05, 0], hr: [.04, 0, 0], c: [.06, 0, 0], L: [.13, .08, .02, 0, 0], R: [-.13, .16, 0, .3, 0], a: [.2, .7, .7], b: [.2, .7, .7], hd: [.35, 0] },
    { at: .09, h: [.04, -.05, -.02], hr: [-.08, 0, -.05], c: [.14, 0, 0], L: [.10, .08, 0, 0, 0], R: [-.12, .56, .22, .7, 0], a: [.3, 1.2, .5], b: [.1, 1.2, .5], hd: [.55, 0] },
    { at: .20, h: [.04, -.08, -.02], hr: [-.02, 0, -.04], c: [.16, 0, 0], L: [.10, .08, 0, 0, 0], R: [-.13, .42, .20, .5, 0], a: [.2, 1.1, .5], b: [.1, 1.1, .5], hd: [.55, 0] },
    { at: .32, h: [.01, -.08, 0], hr: [.06, 0, 0], c: [.10, 0, 0], L: [.12, .08, 0, 0, 0], R: [-.14, .12, .20, 0, 0], a: [.1, .7, .8], b: [.1, .7, .8], hd: [.35, 0] },
    { at: .46, h: [0, -.05, 0], hr: [.06, 0, 0], c: [.06, 0, 0], L: [.13, .08, 0, 0, 0], R: [-.13, .08, .04, 0, 0], a: [.1, .45, .8], b: [.1, .45, .8], hd: [.1, 0] }],
  // a pass killed dead under the sole
  sole: [
    { at: 0, h: [0, -.05, 0], hr: [.04, 0, 0], c: [.08, 0, 0], L: [.13, .08, 0, 0, 0], R: [-.13, .14, .10, 0, 0], a: [.2, .5, .8], b: [.1, .5, .8], hd: [.35, 0] },
    { at: .07, h: [.03, -.08, -.03], hr: [.02, 0, -.02], c: [.12, 0, 0], L: [.11, .08, 0, 0, 0], R: [-.10, .36, .40, -.35, 0], a: [.4, .9, .5], b: [-.2, .9, .6], hd: [.5, 0] },
    { at: .18, h: [.03, -.10, -.02], hr: [.06, 0, -.02], c: [.12, 0, 0], L: [.11, .08, 0, 0, 0], R: [-.09, .33, .38, -.1, 0], a: [.3, .8, .6], b: [0, .8, .6], hd: [.45, 0] },
    { at: .34, h: [.02, -.08, -.01], hr: [.05, 0, 0], c: [.09, 0, 0], L: [.12, .08, 0, 0, 0], R: [-.10, .32, .35, -.05, 0], a: [.1, .6, .7], b: [.1, .6, .7], hd: [.2, 0] },
    { at: .50, h: [0, -.05, 0], hr: [.05, 0, 0], c: [.07, 0, 0], L: [.13, .08, 0, 0, 0], R: [-.13, .08, .06, 0, 0], a: [.1, .4, .8], b: [.1, .4, .8], hd: [0, 0] }],
  // a forearm held against the man on his left: bent, not stretched out. Only this arm is taken from here
  fend: [
    { at: 0, h: [0, -.05, 0], hr: [.05, 0, 0], c: [.08, 0, 0], L: [.13, .08, 0, 0, 0], R: [-.13, .08, 0, 0, 0], a: [.05, .78, 1.25], b: [.1, .3, 1], hd: [0, 0] },
    { at: .4, h: [0, -.05, 0], hr: [.05, 0, 0], c: [.08, 0, 0], L: [.13, .08, 0, 0, 0], R: [-.13, .08, 0, 0, 0], a: [.05, .78, 1.25], b: [.1, .3, 1], hd: [0, 0] }],
};
/** the moment the boot meets the ball, for the kicks */
export const HIT = { curl: .30, chip: .26 };

const V = (x, y, z) => new THREE.Vector3(x, y, z), FPS = 40, PARTS = { h: 3, hr: 3, c: 3, L: 5, R: 5, a: 3, b: 3, hd: 2 };
/** a turn that takes the pair (d0, n0) to (d, n): n is the side the joint bends round, so a knee stays a knee */
export function frame(d0, n0, d, n) { const M = (d, n) => { const y = d.clone().normalize(), x = n.clone().addScaledVector(y, -n.dot(y)).normalize(); return new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y)); }; return new THREE.Quaternion().setFromRotationMatrix(M(d, n).multiply(M(d0, n0).transpose())); }
/** smooth curve through the poses that never swings past them */
function curve(T, Y, t) { let i = 0; const n = T.length - 1; while (i < n - 1 && t > T[i + 1]) i++; const s = (k) => (Y[k + 1] - Y[k]) / (T[k + 1] - T[k]), m = (k) => { if (k <= 0 || k >= n) return 0; const a = s(k - 1), b = s(k); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }, h = T[i + 1] - T[i], u = Math.max(0, Math.min(1, (t - T[i]) / h)), u2 = u * u, u3 = u2 * u; return Y[i] * (2 * u3 - 3 * u2 + 1) + m(i) * h * (u3 - 2 * u2 + u) + Y[i + 1] * (3 * u2 - 2 * u3) + m(i + 1) * h * (u3 - u2); }

/** clips in the same form as the recorded ones: n frames of NB quaternions and the way of the hips. m: bones, parents and rest places of the figure; hands: a pose to borrow the hands from */
export function moves(m, hands) {
  const at = {}; m.bones.forEach((b, i) => { at[b] = i; }); const NB = m.bones.length, P = m.pos.map((p) => V(...p)), rel = (a, b) => P[at[a]].clone().sub(P[at[b]]), E = (r) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'YXZ')), X = V(1, 0, 0), out = {};
  const leg = ['L', 'R'].map((s) => ({ s, hip: rel('thigh' + s, 'hips'), t: rel('shin' + s, 'thigh' + s), k: rel('foot' + s, 'shin' + s) })), arm = ['L', 'R'].map((s) => { const u = rel('fore' + s, 'arm' + s), f = rel('hand' + s, 'fore' + s); return { s, u, f, n: V().crossVectors(u, f).normalize(), g: s === 'L' ? 1 : -1 }; });
  for (const name in MOVES) {
    const K = MOVES[name], dur = K[K.length - 1].at, n = Math.round(dur * FPS) + 1, Q = new Float32Array(n * NB * 4), H = new Float32Array(n * 3), ch = {}; for (const p in PARTS) { const L = K.filter((k) => k[p]); ch[p] = Array.from({ length: PARTS[p] }, (_, i) => [L.map((k) => k.at), L.map((k) => k[p][i])]); }
    for (let f = 0; f < n; f++) {
      const t = f / (n - 1) * dur, v = {}; for (const p in ch) v[p] = ch[p].map(([T, Y]) => curve(T, Y, t)); const q = {}, put = (b, x) => { q[b] = x; };
      const hq = E(v.hr), hp = P[0].clone().add(V(...v.h)); put('hips', hq); put('spine', E(v.c.map((x) => x * .45))); put('chest', E(v.c.map((x) => x * .55))); put('neck', E([v.hd[0] * .4, v.hd[1] * .4, 0])); put('head', E([v.hd[0] * .6, v.hd[1] * .6, 0]));
      for (const l of leg) { // hip and ankle are known, the knee goes where both bones fit, forward
        const g = v[l.s], hip = l.hip.clone().applyQuaternion(hq).add(hp), d = V(g[0], g[1], g[2]).sub(hip), a = l.t.length(), b = l.k.length(), D = Math.min(d.length(), (a + b) * .996); d.normalize(); const F = V(Math.sin(g[4] * .5 + v.hr[1] * .5), 0, Math.cos(g[4] * .5 + v.hr[1] * .5)); F.addScaledVector(d, -F.dot(d)).normalize();
        const c = (a * a - b * b + D * D) / (2 * D), kn = d.clone().multiplyScalar(c).addScaledVector(F, Math.sqrt(Math.max(0, a * a - c * c))), N = V().crossVectors(d, F).negate().normalize(), sh = d.clone().multiplyScalar(D).sub(kn); const w1 = frame(l.t, X, kn, N), w2 = frame(l.k, X, sh, N), w3 = E([g[3], g[4], 0]);
        put('thigh' + l.s, hq.clone().invert().multiply(w1)); put('shin' + l.s, w1.clone().invert().multiply(w2)); put('foot' + l.s, w2.clone().invert().multiply(w3));
      }
      for (const r of arm) { // hanging, raised to the side, then swung to the front; the elbow bends the same way
        const [sw, up, el] = v[r.s === 'L' ? 'a' : 'b'], S = new THREE.Quaternion().setFromAxisAngle(X, -sw), u = V(r.g * Math.sin(up), -Math.cos(up), 0).applyQuaternion(S), fw = V(-r.g * .25, 0, 1).applyQuaternion(S); fw.addScaledVector(u, -fw.dot(u)).normalize(); const f0 = u.clone().multiplyScalar(Math.cos(el)).addScaledVector(fw, Math.sin(el)), N = V().crossVectors(u, fw).normalize(), w1 = frame(r.u, r.n, u, N), w2 = frame(r.f, r.n, f0, N);
        put('arm' + r.s, w1); put('fore' + r.s, w1.clone().invert().multiply(w2));
      }
      for (let b = 0; b < NB; b++) { const x = q[m.bones[b]], o = (f * NB + b) * 4; if (x) { Q[o] = x.x; Q[o + 1] = x.y; Q[o + 2] = x.z; Q[o + 3] = x.w; } else if (hands && /^hand/.test(m.bones[b])) for (let j = 0; j < 4; j++) Q[o + j] = hands[b * 4 + j]; else Q[o + 3] = 1; }
      H[f * 3] = v.h[0]; H[f * 3 + 1] = v.h[1]; H[f * 3 + 2] = v.h[2];
    }
    out[name] = { n, dur, loop: 0, Q, H, made: true, contact: HIT[name] };
  }
  return out;
}
