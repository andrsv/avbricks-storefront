import { Module } from "@medusajs/framework/utils"
import MockBricklinkModuleService from "./service"

export const MOCK_BRICKLINK_MODULE = "mock_bricklink"

export default Module(MOCK_BRICKLINK_MODULE, {
  service: MockBricklinkModuleService,
})
