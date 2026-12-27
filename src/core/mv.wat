;; PhaseLens · blocked matrix-vector accumulation, 8 outputs per block.
;; This module is data-only except for the arithmetic loop; it imports no functions.
(module
 (memory (export "memory") 8 8)
 (func (export "accumulate") (param $wp i32) (param $xp i32) (param $yp i32) (param $n i32) (param $stride i32)
  (local $y0 v128) (local $y1 v128) (local $x v128) (local $a i32) (local $b i32) (local $end i32) (local $stop i32)
  (local.set $end (i32.add (local.get $xp) (i32.shl (local.get $n) (i32.const 2))))
  (local.set $stop (i32.add (local.get $yp) (local.get $stride)))
  (loop $batch
    (local.set $y0 (v128.load (local.get $yp)))
    (local.set $y1 (v128.load offset=16 (local.get $yp)))
    (local.set $a (local.get $wp))
    (local.set $b (local.get $xp))
    (loop $vec
      (local.set $x (v128.load32_splat (local.get $b)))
      (local.set $y0 (f32x4.add (local.get $y0) (f32x4.mul (local.get $x) (v128.load (local.get $a)))))
      (local.set $y1 (f32x4.add (local.get $y1) (f32x4.mul (local.get $x) (v128.load offset=16 (local.get $a)))))
      (local.set $a (i32.add (local.get $a) (local.get $stride)))
      (local.set $b (i32.add (local.get $b) (i32.const 4)))
      (br_if $vec (i32.lt_u (local.get $b) (local.get $end)))
    )
    (v128.store (local.get $yp) (local.get $y0))
    (v128.store offset=16 (local.get $yp) (local.get $y1))
    (local.set $yp (i32.add (local.get $yp) (i32.const 32)))
    (local.set $wp (i32.add (local.get $wp) (i32.const 32)))
    (br_if $batch (i32.lt_u (local.get $yp) (local.get $stop)))
  )
 )
)
