import { describe, expect, it } from "vitest";
import * as barrel from "./index";

describe("features/favorites barrel", () => {
  it("mengekspor FavoritesPage", () => {
    expect(barrel.FavoritesPage).toBeTypeOf("function");
  });

  it("mengekspor useFavorites", () => {
    expect(barrel.useFavorites).toBeTypeOf("function");
  });

  it("mengekspor AskFavoritesBar dan FavoriteButton", () => {
    expect(barrel.AskFavoritesBar).toBeTypeOf("function");
    expect(barrel.FavoriteButton).toBeTypeOf("function");
  });
});
