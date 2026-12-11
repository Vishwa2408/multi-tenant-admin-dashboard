
import { describe, it, expect } from "vitest";

describe("Basic Vitest test", () => {
    it("should correctly add two numbers", () => {
        const result = 10 + 20;

        expect(result).toBe(30);
    });

    it("should correctly check a string", () => {
        const name = "MultiTenant Admin";

        expect(name).toBe("MultiTenant Admin");
    });
});
