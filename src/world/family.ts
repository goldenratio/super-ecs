import { Signal } from '../signal.js';

import type { Entity } from '../entity.js';
import type { Component } from '../component.js';

import { EntityList } from './entity-list.js';

export class Family {
  private readonly _componentNames: ReadonlyArray<symbol>;

  private readonly _entityAddedSignal = new Signal<Entity>();
  private readonly _entityRemovedSignal = new Signal<Entity>();
  private readonly _entities = new EntityList();

  constructor(componentNames: ReadonlyArray<symbol>) {
    this._componentNames = componentNames;
  }

  /**
   * Get the entities of this family.
   */
  getEntities(): ReadonlyArray<Entity> {
    return this._entities.toArray();
  }

  /**
   * Add the entity into the family if match.
   * @param entity
   */
  addEntityIfMatch(entity: Entity): void {
    if (!this._entities.has(entity) && this.matchEntity(entity)) {
      this._entities.add(entity);
      this._entityAddedSignal.dispatch(entity);
    }
  }

  /**
   * Remove the entity into the family if match.
   * @param entity
   */
  removeEntity(entity: Entity): void {
    if (this._entities.has(entity)) {
      this._entities.remove(entity);
      this._entityRemovedSignal.dispatch(entity);
    }
  }

  onComponentAdded(entity: Entity, component: Component): void {
    this.addEntityIfMatch(entity);
  }

  onComponentRemoved(entity: Entity, component: Component): void {
    // return if the entity is not in this family
    if (!this._entities.has(entity)) {
      return;
    }

    // remove the node if the removed component is required by this family
    const names = this._componentNames;
    const len = names.length;
    for (let i = 0; i < len; ++i) {
      if (names[i] === component.name) {
        this._entities.remove(entity);
        this._entityRemovedSignal.dispatch(entity);
      }
    }
  }

  /**
   * Call the cleanup function returned by `add` when done listening.
   */
  get entityAdded(): Signal<Entity> {
    return this._entityAddedSignal;
  }

  /**
   * Call the cleanup function returned by `add` when done listening.
   */
  get entityRemoved(): Signal<Entity> {
    return this._entityRemovedSignal;
  }

  private matchEntity(entity: Entity): boolean {
    const componentNames = this._componentNames;
    const len = componentNames.length;

    for (let i = 0; i < len; ++i) {
      const componentName = componentNames[i];
      if (!componentName || !entity.hasComponent(componentName)) {
        return false;
      }
    }

    return true;
  }
}
