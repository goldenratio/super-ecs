# super-ecs
Entity Component System library for JavaScript/TypeScript games.


- **API Docs:** https://goldenratio.github.io/super-ecs/
- **Example Repo:** https://github.com/goldenratio/super-ecs-example
- **Example Repo (Vanilla JS):** https://github.com/goldenratio/super-ecs-vanilla-js-example
- **CDN:** https://unpkg.com/browse/super-ecs/dist/

> [!NOTE]
> **Status:** Feature Complete

## Install

### NPM
> npm install --save super-ecs

https://www.npmjs.com/package/super-ecs

## Basic Usage
To define a new component, simply implement `Component`.
Note that each component should have a unique `name` property.

```js
const COMPONENT_NAMES = {
  Position: Symbol('Position'),
  Velocity: Symbol('Velocity'),
  Health: Symbol('Health')
};

class Position {
  name = COMPONENT_NAMES.Position;
  constructor({ x = 0, y = 0 }) {
    this.x = x;
    this.y = y;
  }
}

class Velocity {
  name = COMPONENT_NAMES.Velocity;
  constructor({ x = 0, y = 0 }) {
    this.x = x;
    this.y = y;
  }
}

class Health {
  name = COMPONENT_NAMES.Health;
  constructor({ maxHealth = 100 }) {
    this.health = maxHealth;
    this.maxHealth = maxHealth;
  }

  isDead() {
    return this.health <= 0;
  }

  receiveDamage(damage) {
    this.health -= damage;
  }
}
```

An entity is essentially a container of one or more components.

```js
const hero = new Entity();
hero.addComponent(new Position({ x: 0, y: 0 }));
hero.addComponent(new Velocity({ x: 0, y: 0 }));
hero.addComponent(new Health({ maxHealth: 50 }));
```

The system is responsible for updating the entities.
In a real game there may be a lot of systems, like `CollisionSystem`,
`RenderSystem`, `ControlSystem` etc.

```js
class PhysicSystem extends System {

  update(delta) {

   const entities = this.world.getEntities([COMPONENT_NAMES.Position, COMPONENT_NAMES.Velocity]);
   entities.forEach(entity => {
       const position = entity.getComponent(COMPONENT_NAMES.Position);
       const velocity = entity.getComponent(COMPONENT_NAMES.Velocity);
       if (position && velocity) {
          position.x += velocity.x * delta;
          position.y += velocity.y * delta;
       }
   });
  }
}
```

The world is the container of all the entities and systems.
Calling the `update` method will *sequentially* update all the systems,
in the order they were added.

```js
const world = new World();

world.addEntity(hero);
// ... add other entities

world.addSystem(new PhysicSystem());
// ... add other systems

requestAnimationFrame(function () {
    world.update(/* interval */);
})
```

A system is notified when it is added or removed from the world:

```js
class MySystem extends System {

  addedToWorld(world) {
    super.addedToWorld(world);
    // Code to handle being added to world. Remember to call `super`.
  }

  removedFromWorld(world) {
      super.removedFromWorld(world);
      // Code to handle being removed from world.. Remember to call `super`.
    }
}
```

The world dispatches synchronous signals when entities enter or leave a matching component family.

```js
class MySystem extends System {
  _cleanup = [];

  addedToWorld(world) {
    super.addedToWorld(world);

    this._cleanup.push(
      world.entityAdded([COMPONENT_NAMES.Position, COMPONENT_NAMES.Velocity])
        .add(entity => {
          // Called when an entity with both components enters the world,
          // or gains the missing component while already in the world.
        }),
      world.entityRemoved([COMPONENT_NAMES.Position, COMPONENT_NAMES.Velocity])
        .add(entity => {
          // Called when a matching entity leaves the world,
          // or loses one of the required components.
        }),
    );
  }

  removedFromWorld(world) {
    this._cleanup.forEach(remove => remove());
    this._cleanup = [];
    super.removedFromWorld(world);
  }
}
```

See the [migration guide](./MIGRATION_GUIDE.md) for API changes and an optional
RxJS adapter for using operators such as `take(1)`.

## Release

### NPM
```console
npm version {major | minor | patch}
npm publish

# If you have ignore-scripts enabled
npm version {major | minor | patch}
npm run version
npm run postversion
npm publish

```
