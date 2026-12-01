import * as THREE from 'three'
import type { Audio } from '../engine/audio'
import type { Renderer } from '../engine/renderer'
import { LEVELS, TOTAL_QUESTIONS, personalizedLevels, type Level } from './content'
import { advanceQuiz, answerQuiz, createQuizRun, currentQuestion, tickQuiz, type AnswerResult, type QuizRun } from './quiz'

export type Mode = 'attract' | 'playing' | 'paused' | 'ended'

export type GameHooks = {
  answer(result: AnswerResult): void
  end(run: QuizRun): void
}

/**
 * A calm, abstract 3D arena for the quiz. It deliberately contains no characters: the depth,
 * glowing level nodes, orbiting rings and motion feedback make the questions feel like a game.
 */
export class Game {
  mode: Mode = 'attract'
  run: QuizRun = createQuizRun('', '', LEVELS, TOTAL_QUESTIONS)
  reducedMotion = false
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
  private readonly arena = new THREE.Group()
  private readonly nodes: THREE.Mesh[] = []
  private readonly orbiters: THREE.Mesh[] = []
  private readonly renderer: Renderer
  private readonly audio: Audio
  private readonly hooks: GameHooks
  private time = 0
  private ended = false
  private activeLevels: Level[] = LEVELS
  private readonly cameraTarget = new THREE.Vector3()
  private readonly cameraPosition = new THREE.Vector3()

  constructor(renderer: Renderer, audio: Audio, hooks: GameHooks) {
    this.renderer = renderer
    this.audio = audio
    this.hooks = hooks
    this.scene.background = new THREE.Color('#070d24')
    this.scene.fog = new THREE.FogExp2('#070d24', 0.018)
    this.scene.add(this.arena)
    this.buildArena()
    this.camera.position.set(0, 5.6, 12.5)
    this.camera.lookAt(0, 1.2, 0)
  }

  start(playerName: string, center: string): void {
    this.activeLevels = personalizedLevels(playerName, center)
    this.run = createQuizRun(playerName, center, this.activeLevels, TOTAL_QUESTIONS)
    this.mode = 'playing'
    this.ended = false
    this.audio.play('ui')
    this.audio.playLevelOneIntro()
  }

  pause(): void {
    if (this.mode === 'playing') this.mode = 'paused'
  }

  resume(): void {
    if (this.mode === 'paused') this.mode = 'playing'
  }

  toTitle(): void {
    this.mode = 'attract'
    this.ended = false
  }

  answer(selected: number): void {
    if (this.mode !== 'playing') return
    const result = answerQuiz(this.run, selected, this.activeLevels)
    if (result.run === this.run) return
    this.run = result.run
    this.audio.play(result.result.correct ? 'pickup' : 'hurt')
    this.hooks.answer(result.result)
    if (result.result.completed) {
      this.mode = 'ended'
      this.ended = true
      this.audio.play('win')
      this.hooks.end(this.run)
    }
  }

  advance(): void {
    if (this.mode !== 'playing') return
    const before = this.run.levelIndex
    this.run = advanceQuiz(this.run, this.activeLevels)
    if (this.run.levelIndex !== before) this.audio.play('ui')
  }

  step(dt: number): void {
    if (this.mode !== 'playing') return
    const next = tickQuiz(this.run, dt)
    this.run = next
    if (next.phase === 'lost' && !this.ended) {
      this.mode = 'ended'
      this.ended = true
      this.audio.play('lose')
      this.hooks.end(next)
    }
  }

  render(_alpha: number, frameSeconds: number): void {
    this.time += frameSeconds
    const motion = this.reducedMotion ? 0.12 : 1
    this.arena.rotation.y += frameSeconds * 0.045 * motion
    this.arena.position.y = Math.sin(this.time * 0.42) * 0.12 * motion
    for (const [index, node] of this.nodes.entries()) {
      node.rotation.x += frameSeconds * (0.22 + index * 0.012) * motion
      node.rotation.z -= frameSeconds * 0.16 * motion
      const scale = 1 + Math.sin(this.time * 1.9 + index) * 0.06 * motion
      node.scale.setScalar(scale)
    }
    for (const [index, orb] of this.orbiters.entries()) {
      const angle = this.time * (0.26 + index * 0.035) + index * 2.1
      orb.position.set(Math.cos(angle) * (4.3 + index * 0.65), 1.8 + Math.sin(angle * 1.4) * 0.8, Math.sin(angle) * (3.3 + index * 0.5))
    }
    const target = this.cameraTarget.set(0, this.mode === 'attract' ? 1.1 : 1.35, 0)
    const camAngle = this.time * 0.04
    const distance = this.mode === 'attract' ? 12.5 : 12.1
    this.cameraPosition.set(Math.sin(camAngle) * distance, 5.6 + Math.sin(this.time * 0.25) * 0.4, Math.cos(camAngle) * distance)
    this.camera.position.lerp(this.cameraPosition, 0.035)
    this.camera.lookAt(target)
    this.renderer.render(this.scene, this.camera)
  }

  currentQuestion() {
    return currentQuestion(this.run, this.activeLevels)
  }

  private buildArena(): void {
    const ambient = new THREE.HemisphereLight('#b6c7ff', '#0b1330', 1.5)
    this.scene.add(ambient)
    const key = new THREE.DirectionalLight('#ffffff', 3.4)
    key.position.set(4, 8, 6)
    key.castShadow = true
    this.scene.add(key)
    const cyan = new THREE.PointLight('#66e3ff', 16, 18, 2)
    cyan.position.set(-4, 3, 2)
    this.scene.add(cyan)
    const violet = new THREE.PointLight('#9c8cff', 13, 16, 2)
    violet.position.set(4, 2, -3)
    this.scene.add(violet)

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 8.2, 0.34, 96),
      new THREE.MeshStandardMaterial({ color: '#111a3e', metalness: 0.72, roughness: 0.28, emissive: '#0b1233', emissiveIntensity: 0.8 }),
    )
    floor.position.y = -0.55
    floor.receiveShadow = true
    this.arena.add(floor)

    const ringMaterial = new THREE.MeshBasicMaterial({ color: '#334a9c', transparent: true, opacity: 0.62 })
    for (const radius of [3.2, 4.75, 6.2]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.018, 8, 128), ringMaterial)
      ring.rotation.x = Math.PI / 2
      ring.position.y = -0.32
      this.arena.add(ring)
    }

    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.35, 1),
      new THREE.MeshStandardMaterial({ color: '#66e3ff', emissive: '#2a9ab9', emissiveIntensity: 2.4, metalness: 0.25, roughness: 0.18, transparent: true, opacity: 0.9 }),
    )
    core.position.y = 1.4
    core.castShadow = true
    this.arena.add(core)

    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.055, 12, 80), new THREE.MeshBasicMaterial({ color: '#ffd35c', transparent: true, opacity: 0.9 }))
    coreRing.rotation.x = Math.PI / 2.4
    coreRing.position.y = 1.4
    this.arena.add(coreRing)

    LEVELS.forEach((level, index) => {
      const angle = (index / LEVELS.length) * Math.PI * 2
      const node = new THREE.Mesh(
        new THREE.OctahedronGeometry(index === 9 ? 0.46 : 0.32, 0),
        new THREE.MeshStandardMaterial({ color: level.accent, emissive: level.accent, emissiveIntensity: 1.7, metalness: 0.42, roughness: 0.22 }),
      )
      node.position.set(Math.cos(angle) * 4.75, 0.15 + (index % 2) * 0.55, Math.sin(angle) * 4.75)
      node.castShadow = true
      this.nodes.push(node)
      this.arena.add(node)
    })

    for (let index = 0; index < 5; index += 1) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.08 + index * 0.018, 12, 12), new THREE.MeshBasicMaterial({ color: index % 2 ? '#9c8cff' : '#66e3ff' }))
      this.orbiters.push(orb)
      this.arena.add(orb)
    }

    const grid = new THREE.GridHelper(18, 36, '#1b2d69', '#101b42')
    grid.position.y = -0.35
    ;(grid.material as THREE.Material).transparent = true
    ;(grid.material as THREE.Material).opacity = 0.22
    this.arena.add(grid)
  }
}
